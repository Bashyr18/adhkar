import sys,os
from PIL import Image
d,*n=sys.argv[1:];m=Image.new('RGB',(1920,540*((len(n)+1)//2)))
for i,k in enumerate(n):
    p=f'{d}/{k}.png'
    if os.path.exists(p): m.paste(Image.open(p).convert('RGB').resize((960,540),1),((i%2)*960,(i//2)*540))
m.save(d+'/sheet.png')
