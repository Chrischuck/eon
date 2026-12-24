"""Review former distribution anchors against MDD 2.5 and IOC 15.2.

The regional list for each numbered bird is hand checked. For mammals
keep accepted, unique binomials with confirmed family identity. Two MDD
rows have inconsistent status fields, so don't infer extinction from one
flag or from a record's age alone.
"""
import argparse
import csv
import io
import json
from pathlib import Path
from zipfile import ZipFile

from area_codes import areas
from bird_areas import ioc_species
import journey_catalog as c

ROOT = Path("assets/geography")
# Names whose family changed in the taxonomy. Check both classifications.
CROSSWALK = {
    "Chaeropus ecaudatus": ("Chaeropodidae", "Peramelidae"),
    "Chaeropus yirratji": ("Chaeropodidae", "Peramelidae"),
    "Geocapromys thoracatus": ("Echimyidae", "Capromyidae"),
    "Geocapromys columbianus": ("Echimyidae", "Capromyidae"),
    "Plagiodontia ipnaeum": ("Echimyidae", "Capromyidae"),
    "Prolagus sardus": ("Prolagidae", "Ochotonidae"),
    "Macrotis leucura": ("Thylacomyidae", "Peramelidae")
}


def validate_birds(avian):
    avi = {row["scientificName"] for row in json.loads(avian.read_text())["species"]
           if row.get("extinctionStatus") == "Extinct"}
    ioc = {name for name, _, _, status in ioc_species("sources/ioc_15_2.xlsx")
           if status in ("†", "††")}
    seen = set()
    for line in (ROOT / "former-birds.tsv").read_text().splitlines():
        key, name, source, raw = line.split("\t")
        tid = int(key)
        assert source in ("avilist", "ioc") and tid not in seen
        assert c.name(tid) == name and c.ranks[tid] == 1 and 8782 in c.ancestors(tid)
        assert name in (avi if source == "avilist" else ioc), name
        assert json.loads(raw)
        seen.add(tid)
    print("Former bird regions checked", len(seen))


def former_mammals():
    with ZipFile("sources/MDD.zip") as z, z.open("MDD/MDD_v2.5_6904species.csv") as f:
        rows = [r for r in csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig"))
                if r["extinct"] == "1" and r["iucnStatus"] == "EX" and r["domestic"] == "0"]
    names = [r["sciName"].replace("_", " ") for r in rows]
    lookup = c.index(set(names), {1})
    index, extra = areas()
    grouped = json.loads(Path("regions.js").read_text().split("=", 1)[1].strip()[:-1])
    aliases = {"Galápagos Islands": "Galápagos", "Christmas Island": "Christmas I."}
    index["Galápagos"] = next(i for i, r in enumerate(grouped) if r[0] == "Galápagos")
    curated = {item["id"] for item in json.loads((ROOT / "studies.json").read_text())}
    result = {}
    for r, name in zip(rows, names):
        ids = [k for k in lookup[1, name] if 40674 in c.ancestors(k)]
        if len(ids) != 1 or ids[0] in curated:
            continue
        tid = ids[0]
        family = next((c.name(k) for k in c.ancestors(tid) if c.ranks[k] == 3), None)
        if family != r["family"] and CROSSWALK.get(name) != (r["family"], family):
            print("Unverified family", name, r["family"], family)
            continue
        if "Marine" in r["biogeographicRealm"]:
            print("Marine mammal needs a coastal source", name)
            continue
        sites = []
        for place in r["countryDistribution"].split("|"):
            if not place or "?" in place:
                continue
            key = aliases.get(place, place)
            if key in index:
                x, y = grouped[index[key]][1:3]
            elif key in extra:
                x, y = extra[key]
            else:
                print("Missing geographic reference", key)
                continue
            sites.append([x, y, place])
        if sites:
            assert tid not in result
            result[tid] = [str(tid), name, r["id"], json.dumps(sites, ensure_ascii=False, separators=(",", ":"))]
    print("Former mammal regions checked", len(result))
    return "".join("\t".join(result[tid]) + "\n" for tid in sorted(result))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--birds", type=Path, required=True)
    cli.add_argument("--write", action="store_true")
    args = cli.parse_args()
    c.load()
    validate_birds(args.birds)
    output = ROOT / "former-mammals.tsv"
    content = former_mammals()
    if args.write:
        output.write_text(content)
    else:
        assert output.read_text() == content, "Mammal history differs from source data"
