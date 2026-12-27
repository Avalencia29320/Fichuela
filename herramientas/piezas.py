K='#1f2a44';TEAL='#a5dcd6';CORAL='#f08a6c';SAND='#fae3ae';GOLD='#f7c948';WOOD='#d9a066';WOOD2='#b97f48';GREEN='#a8d08d'
def g(x,y,s,c,r=0,sx=1): return f'<g transform="translate({x} {y}) rotate({r}) scale({s*sx} {s})">{c}</g>'
def p(d,f='none',w=2.4,s=K,extra=''): return f'<path d="{d}" fill="{f}" stroke="{s}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'
def c(x,y,r,f='#fff',w=2.4,s=K): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" stroke="{s}" stroke-width="{w}"/>'
def dot(x,y,r=2.4,f=K): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/>'
def limb(d,f,w=9): return p(d,w=w+4.6)+p(d,w=w,s=f)
def svg(vb,body,w,h=None,cls=''):
    return f'<svg class="{cls}" viewBox="{vb}" style="width:{w}mm;{"height:%smm"%h if h else ""}" xmlns="http://www.w3.org/2000/svg">{body}</svg>'
def pirate(leg,tor,w,skin,shirt,hat,beard=None,hair=None,arm='down',stripes=False,wink=False):
    hip=-leg;sh=hip-tor;cy=sh-17;o=''
    if hair:
        for x,y,r in((-22,-2,11),(-25,12,11),(-20,25,9),(22,-2,11),(25,12,11),(20,25,9)): o+=c(x,cy+y,r,hair)
        for x,y,r in((-21,2,10),(-22,12,9),(21,2,10),(22,12,9)): o+=dot(x,cy+y,r-1,hair)
    for s in(-1,1):
        x=s*w*.27
        o+=limb(f'M{x} {hip-4} V-8','#fff' if s<0 else '#fff',10)
        o+=p(f'M{x-7} -16 H{x+7} V-7 Q{x+7+ (5 if s>0 else 0)} -6 {x+7+(5 if s>0 else 0)} 0 H{x-7-(5 if s<0 else 0)} Q{x-7-(5 if s<0 else 0)} -6 {x-7} -7Z',WOOD2)
    a=w/2
    if arm=='tele':
        o+=limb(f'M{-a+3} {sh+9} Q{-a-14} {sh+18} {-a-4} {hip-8}',shirt)+c(-a-3,hip-6,5,skin)
    elif arm=='wave':
        o+=limb(f'M{-a+3} {sh+9} Q{-a-14} {sh+18} {-a-4} {hip-8}',shirt)+c(-a-3,hip-6,5,skin)
        o+=limb(f'M{a-3} {sh+9} Q{a+16} {sh+8} {a+19} {sh-14}',shirt)+c(a+19,sh-19,5.5,skin)
    else:
        for s in(-1,1): o+=limb(f'M{s*(a-3)} {sh+9} Q{s*(a+11)} {sh+18} {s*(a+5)} {hip-3}',shirt)+c(s*(a+5),hip-1,5,skin)
    o+=p(f'M{-a+3} {sh+2} Q0 {sh-3} {a-3} {sh+2} L{a} {hip} H{-a}Z',shirt)
    if stripes:
        n=max(2,int(tor/10))
        for i in range(1,n): 
            y=sh+2+i*(tor-8)/n; o+=p(f'M{-a+3} {y} H{a-3}',w=3.2)
    else:
        o+=p(f'M0 {sh} V{hip}')+''.join(dot(5,sh+10+i*9,1.8,GOLD) for i in range(int((tor-12)/9)))
    o+=p(f'M{-a} {hip-7} H{a} V{hip+1} H{-a}Z',K)+p(f'M-5 {hip-8} H5 V{hip+2} H-5Z',GOLD)
    if arm=='tele':
        o+=limb(f'M{a-3} {sh+9} Q{a+20} {sh+12} {a+16} {cy+6}',shirt)
    o+=c(0,cy,21,skin)
    if beard: o+=p(f'M-20.5 {cy+3} Q-10 {cy+4} -8 {cy+7} Q0 {cy+2} 8 {cy+7} Q10 {cy+4} 20.5 {cy+3} Q22 {cy+26} 0 {cy+31} Q-22 {cy+26} -20.5 {cy+3}Z',beard)
    o+=dot(-7.5,cy-3)+dot(7.5,cy-3)
    o+=p(f'M-6 {cy+11} Q0 {cy+17} 6 {cy+11}' if beard else f'M-8 {cy+7} Q0 {cy+16} 8 {cy+7}',w=2.2)
    if not beard: o+=dot(-13.5,cy+5,3.2,CORAL)+dot(13.5,cy+5,3.2,CORAL)
    if hat=='cap':
        o+=p(f'M-33 {cy-9} Q-30 {cy-20} -21 {cy-24} Q-16 {cy-43} 0 {cy-39} Q16 {cy-43} 21 {cy-24} Q30 {cy-20} 33 {cy-9} Q0 {cy-21} -33 {cy-9}Z',K)
        st='';import math
        for i in range(10):
            r=6.5 if i%2==0 else 2.8;t=math.radians(-90+36*i);st+=('M' if i==0 else 'L')+f'{r*math.cos(t):.2f} {cy-27+r*math.sin(t):.2f} '
        o+=f'<path d="{st}Z" fill="{GOLD}"/>'
    else:
        o+=p(f'M19 {cy-8} l13 -4 l-2 9 l5 7 l-14 -6Z',hat)+p(f'M-21 {cy-6} Q-21 {cy-26} 0 {cy-26} Q21 {cy-26} 21 {cy-6} Q0 {cy-14} -21 {cy-6}Z',hat)
        for x,y in((-9,-16),(1,-20),(11,-15)): o+=dot(x,cy+y,1.8,'#fff')
    if arm=='tele':
        o+=g(6,cy-3,1,p('M0 -4 H16 V4 H0Z',GOLD)+p('M16 -5.5 H32 V5.5 H16Z',GOLD)+p('M32 -7.5 H46 V7.5 H32Z',GOLD),-12)+c(a+16,cy+2,5.5,skin)
    return o
def parrot(col=GREEN):
    return (p('M-7 16 L-13 44 L-3 40 L3 46 L8 18Z',CORAL)+p('M0 -34 C20 -34 21 -8 14 10 Q8 22 0 22 Q-10 22 -15 8 C-21 -10 -18 -34 0 -34Z',col)
     +p('M-15 -6 Q-22 14 -8 24 Q2 12 -1 -4 Q-8 -10 -15 -6Z',TEAL)+p('M-9 4 Q-11 12 -9 16')
     +c(6,-20,8,'#fff')+dot(7,-20,2.6)+p('M12 -26 Q27 -24 21 -9 Q17 -15 11 -14Z',GOLD)
     +p('M-3 -34 Q-10 -44 -14 -40 M0 -34 Q-2 -46 -6 -48')+p('M-3 22 v6 M4 22 v6'))
def flyer(col=GREEN):
    return (p('M-22 4 L-44 0 L-38 8 L-45 14 L-20 12Z',CORAL)+p('M-4 4 Q-22 -14 -18 -34 Q2 -28 12 0Z',TEAL)
     +p('M-24 6 Q-10 -8 14 -6 Q30 -8 28 6 Q22 20 0 18 Q-16 18 -24 6Z',col)+p('M-8 4 Q-14 -18 -2 -34 Q14 -18 10 4Z',TEAL)
     +c(20,1,5.5,'#fff')+dot(21,1,2.1)+p('M27 -4 Q41 -2 35 9 Q31 5 27 6Z',GOLD))
def fish(col):
    return p('M-18 0 L-34 -12 L-30 0 L-34 12Z',col)+p('M-6 -11 Q2 -22 12 -10',col)+p('M-20 0 Q0 -24 24 0 Q0 24 -20 0Z',col)+dot(12,-3,2.4)+p('M4 -9 Q9 0 4 9')+p('M17 5 Q20 5 21 3')+p('M-9 -4 q4 4 0 8',w=2)
def bee():
    return p('M-3 -9 Q-16 -26 -20 -14 Q-19 -6 -3 -9Z','#fff')+p('M1 -9 Q0 -30 11 -24 Q16 -14 1 -9Z','#fff')+p('M-18 0 Q-14 -12 2 -11 Q18 -11 18 1 Q17 12 2 12 Q-14 12 -18 0Z',GOLD)+p('M-8 -9 Q-5 0 -8 10 M1 -11 Q4 0 1 12',w=4)+dot(11,-1,2.2)+p('M10 6 q3 1 5 -2',w=2)+p('M12 -10 Q14 -18 19 -17 M16 -7 Q21 -13 24 -10',w=2)+p('M-18 0 h-5')
def chest(op):
    b=p('M0 0 H84 V44 H0Z',WOOD)+p('M12 0 V44 M72 0 V44',w=2.4)+p('M0 22 H84',w=1.6)
    if op:
        import random;r=random.Random(3)
        co=''.join(c(8+i*8.6,-3-(6 if 1<i<7 else 0)-(5 if 3<i<6 else 0),6.5,GOLD,2) for i in range(9))
        return p('M4 0 L-4 -34 Q-2 -50 14 -50 H70 Q86 -50 88 -34 L80 0Z',WOOD2)+p('M10 -2 L4 -32 H80 L74 -2Z',K)+co+b+p('M35 -2 H49 V10 H35Z',GOLD)
    return p('M0 0 Q-1 -30 18 -30 H66 Q85 -30 84 0Z',WOOD)+p('M12 0 Q11 -26 22 -30 M72 0 Q73 -26 62 -30')+b+p('M33 -6 H51 V14 H33Z',GOLD)+dot(42,2,3)+p('M42 3 V9',w=2.6)
def rope(long):
    if long: d='M6 46 C-4 20 22 8 30 30 S50 66 60 36 S84 6 94 32 S112 62 122 30'
    else: d='M44 40 Q60 22 80 38'
    e=(122,30) if long else (80,38); s=(6,46) if long else (44,40)
    fr=''.join(p(f'M{x} {y} l{dx} {dy}',w=2) for x,y in(e,s) for dx,dy in((9 if x==e[0] else -9,2),(7 if x==e[0] else -7,8),(8 if x==e[0] else -8,-5)))
    return fr+p(d,w=12)+p(d,w=8,s=SAND)+f'<path d="{d}" fill="none" stroke="{WOOD2}" stroke-width="8" stroke-dasharray="1.8 6"/>'
def palm():
    t='M-5 0 Q-2 -34 8 -62 L15 -59 Q7 -32 8 0Z'
    l=''.join(g(11,-62,1,p('M0 0 Q18 -20 42 2 Q36 0 33 5 Q28 0 24 5 Q19 0 15 5 Q8 -1 0 0Z',GREEN),r,sx) for r,sx in((25,1),(-20,1),(-25,-1),(20,-1),(-62,1)))
    return p(t,WOOD)+p('M-3 -14 h11 M-1 -28 h10 M3 -42 h9',w=2)+l+c(7,-56,5,WOOD2)+c(16,-55,5,WOOD2)
def ship():
    # cubierta en y=0, x de -95 a 95
    o=p('M-4 0 V-106 H4 V0Z',WOOD2)
    o+=g(0,8,1,p('M8 -98 Q56 -84 50 -34 Q30 -44 8 -38Z','#fff')+p('M31 -87 Q48 -66 43 -36 Q36 -41 27 -41 Q36 -70 19 -94Z',CORAL,2))
    o+=p('M0 -104 V-122 M0 -122 L30 -113 L0 -104Z',K)
    o+=p('M-104 -14 H-62 V0 H70 V-10 H108 Q96 34 66 46 H-66 Q-96 34 -104 -14Z',WOOD)
    o+=p('M-95 14 H97 M-83 30 H84',w=1.8)
    for x in(-45,-10,25,58): o+=c(x,21,7.5,TEAL)
    return o
def wave(w,y,a,l,f,h,off=0):
    d=f'M{-l+off} {y}';x=-l+off
    while x<w: d+=f' q{l/4} {-a} {l/2} 0 t{l/2} 0'; x+=l
    return p(d+f' V{y+h} H{-l} Z',f,2.2)
