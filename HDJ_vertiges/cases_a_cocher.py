import sys,zipfile,shutil,os
f=sys.argv[1];src=f+'.tmp';shutil.move(f,src)
zi=zipfile.ZipFile(src);zo=zipfile.ZipFile(f,'w',zipfile.ZIP_DEFLATED)
old='<w:r><w:sym w:char="2610" w:font="MS Gothic"/></w:r>'
new='<w:r><w:rPr><w:rFonts w:ascii="MS Gothic" w:eastAsia="MS Gothic" w:hAnsi="MS Gothic" w:hint="eastAsia"/></w:rPr><w:t>☐</w:t></w:r>'
for it in zi.infolist():
    if it.filename.endswith('/'): continue
    d=zi.read(it.filename)
    if it.filename=='word/document.xml':
        s=d.decode();print('cases:',s.count(old));d=s.replace(old,new).encode()
    zo.writestr(it,d)
zo.close();os.remove(src)
