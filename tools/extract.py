import collections,zipfile
f=zipfile.ZipFile('sources/pbdb.zip').open('occurrence.txt')
next(f)
counts=collections.Counter()
with open('sources/sites.tsv','wb') as out:
 for line in f:
    row=line.rstrip(b'\n').split(b'\t')
    if len(row)<161 or not row[91] or not row[92] or not row[119]:continue
    counts[row[119]]+=1
    out.write(b'\t'.join(row[i] for i in [0,91,92,119,120,153,154,155,156,157,159])+b'\n')
print(sum(counts.values()),counts.most_common(15))
