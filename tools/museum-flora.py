"""Read the Royal Danish Library's unmodified Flora Danica name index.

Usage: python3 tools/museum-flora.py DIRECTORY --kew FILE --usda FILE --ncbi FILE [--fetch]
Only --fetch accesses the web. The input is a pinned public catalog.
The sheet contains shared strings and plain numbers, with no formulas.
"""

import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

INDEX = "Index_FloraDanica.xlsx"
URL = ("https://loar.kb.dk/server/api/core/bitstreams/"
       "1afb1c96-9c82-4c75-a6eb-1abbf4b0711b/content")
SHA256 = "fc2001cd6636d780d70ce8606b4acd5e661c06c7396687a1e12e01ce4eb9f335"


def extract(data):
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise ValueError("The Flora Danica index has changed. Review it before importing.")
    with zipfile.ZipFile(io.BytesIO(data)) as book:
        strings = ["".join(s.itertext()) for s in
                   ET.fromstring(book.read("xl/sharedStrings.xml"))]
        sheet = ET.fromstring(book.read("xl/worksheets/sheet1.xml"))
    records = []
    for row in sheet.findall(".//{*}row"):
        record = {}
        for cell in row.findall("{*}c"):
            key = cell.get("r").rstrip("0123456789")
            value = cell.findtext("{*}v")
            if cell.find("{*}f") is not None:
                raise ValueError("Unexpected formula in plate index")
            record[key] = strings[int(value)] if cell.get("t") == "s" else value
        records.append(record)
    if len(records) != 3241 or records[0]["G"] != "Note":
        raise ValueError("Invalid record count or identification column")
    return records


def checklist(archive, records):
    """Keep only exact names, homotypic links and the accepted parents."""
    species = {name for record in records[1:] for name in
               re.findall(r"^Latinsk navn: ([A-Z][a-z]+ [a-z][a-z-]+) ",
                          record.get("G", ""), flags=re.MULTILINE)}
    return plant_names(archive, species)


def plant_names(archive, species):
    result = {}
    accepted = {}
    lookup = set()
    with zipfile.ZipFile(archive) as z:
        # Two passes keep the 300 MB names table off the heap.
        def rows():
            with z.open("wcvp_names.csv") as data:
                text = io.TextIOWrapper(data, encoding="utf-8-sig")
                header = next(text).rstrip().split("|")
                if (header[21], header[26], header[28]) != (
                        "taxon_name", "homotypic_synonym", "powo_id"):
                    raise ValueError("Unexpected columns in WCVP. Use v16.")
                for line in text:
                    row = line.rstrip("\r\n").split("|")
                    if len(row) != len(header):
                        raise ValueError("Malformed WCVP record")
                    if row[5] or row[7] or row[29] or row[2] not in ("Species", "Subspecies", "Variety"):
                        continue
                    yield row

        for row in rows():
            if row[6] + " " + row[8] not in species:
                continue
            result.setdefault(row[21], []).append({
                "id": row[0], "rank": row[2], "status": row[3], "family": row[4],
                "authority": row[22], "accepted": row[23],
                "homotypic": row[26] == "T", "parent": row[27], "key": row[28],
            })
            lookup.add(row[23])
        for row in rows():
            if row[0] in lookup and row[3] == "Accepted":
                accepted[row[0]] = {
                    "name": row[21], "rank": row[2], "family": row[4], "key": row[28],
                    "parent": row[27],
                }
    return {"taxa": result, "accepted": accepted}


def common_names(archive):
    """Join the two USDA PLANTS ColDP tables by stable plant symbol."""
    names = {}
    plants = {}
    with zipfile.ZipFile(archive) as z:
        def table(member):
            with z.open(member) as handle:
                yield from csv.DictReader(io.TextIOWrapper(handle, encoding="utf-8-sig"),
                                         delimiter="\t")
        for row in table("VernacularName.tsv"):
            if row["col:language"] == "eng":
                names.setdefault(row["col:taxonID"], set()).add(row["col:name"])
        for row in table("NameUsage.tsv"):
            if row["col:status"] != "accepted" or row["col:rank"] != "species":
                continue
            common = names.get(row["col:ID"], set())
            if len(common) == 1:
                plants.setdefault(row["col:scientificName"], []).append({
                    "code": row["col:ID"], "family": row["col:family"],
                    "english": next(iter(common)),
                })
    # A broad label such as "sedge" can identify several different plants.
    # Do not promote it to a display name for an individual taxon.
    owners = {}
    for latin, entries in plants.items():
        for entry in entries:
            owners.setdefault(entry["english"].casefold(), set()).add(latin)
    return {name: entries for name, entries in plants.items()
            if len(entries) == 1 and len(owners[entries[0]["english"].casefold()]) == 1}


def authorities(dump, records):
    """Keep full NCBI name authorities for single-subject Lange entries.

    A historical binomial alone cannot separate homonyms. Compare names and
    authors with the NCBI entry and then check the biological group in JS.
    """
    names = {latin.encode() for record in records[1:] for latin in re.findall(
        r"^Lange nomenklator: ([A-Z][a-z]+ [a-z][a-z-]+) ", record.get("G", ""), flags=re.M)}
    return name_authorities(dump, names)


def name_authorities(dump, names):
    result = {}
    with dump.open("rb") as f:
        for row in f:
            if not row.endswith(b"\tauthority\t|\n"):
                continue
            key, label, _ = row.split(b"\t|\t", 2)
            name = b" ".join(label.split(b" ", 2)[:2])
            if name in names:
                result.setdefault(int(key), []).append(label.decode())
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--fetch", action="store_true")
    parser.add_argument("--ncbi", type=Path, required=True, help="NCBI names.dmp for name authority checks")
    parser.add_argument("--kew", type=Path, required=True, help="Kew WCVP v16 archive")
    parser.add_argument("--usda", type=Path, required=True, help="USDA PLANTS ColDP archive")
    args = parser.parse_args()
    args.directory.mkdir(parents=True, exist_ok=True)
    index = args.directory / INDEX
    if index.exists():
        data = index.read_bytes()
    elif args.fetch:
        request = urllib.request.Request(
            URL, headers={"User-Agent": "EonMuseum/1.0 (+https://github.com/Chrischuck/eon)"})
        with urllib.request.urlopen(request, timeout=40) as response:
            data = response.read(1_000_000)
    else:
        parser.error(f"Save {INDEX} in the source directory or specify --fetch")
    records = extract(data)
    if not index.exists():
        with index.open("xb") as stream:
            stream.write(data)
    output = args.directory / "metadata.json"
    output.write_text(json.dumps(records, ensure_ascii=False), encoding="utf-8")
    print(f"{len(records) - 1} verified plate records in {output}")
    names = checklist(args.kew, records)
    names["usda"] = common_names(args.usda)
    names["authorities"] = authorities(args.ncbi, records)
    (args.directory / "botany.json").write_text(
        json.dumps(names, ensure_ascii=False), encoding="utf-8"
    )
    print(f"Read {len(names['taxa'])} matching scientific names and "
          f"{len(names['usda'])} USDA entries")


if __name__ == "__main__":
    main()
