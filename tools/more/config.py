# More Golfklubb at Soderakra, in Smaland just north-east of Blekinge: what the general builder (../course.py) needs to know.
NAME='Möre Golfklubb';VAR='MORE';OUT='more.js'
LA,LO=56.4494,16.0935                 # origin of the metre grid
HX,HY=870,600                         # half width and half height of the area, m
BBOX=(16.0790,56.4440,16.1080,56.4555)
RING='230938202'                      # OpenStreetMap way: the club's boundary, used as the out of bounds line
OOBHOLES=(9,10,11,12,13,15)           # the holes where the course guide draws one
EDGE={10:[[(-598,191),(-547,176),(-422,-121),(-385,-170)]]}   # only the side towards the field, not across the river
RIVER=1.5                             # sea.json is the river Bruatorpsan, at this height
RAISE=1                               # the greens are built up by about this much, m
# OpenStreetMap ways that are wrong: bunkers that are grass by now, and two that are ponds
DROP=['230938356','230938361','230938363','230938368','230938369','230938378','230938384','230938390','230938398','230938402','230938407','230938412']
# hole, metres from the orange (not used here: the red), red, blue, yellow and white tee, par, stroke index
CARD="""1 119 119 174 174 192 3 12|2 309 309 394 450 469 5 2|3 274 274 274 320 330 4 16|4 105 105 105 115 135 3 18|5 398 398 448 507 542 5 4|6 267 267 267 330 379 4 8|7 133 133 133 162 187 3 6|8 292 292 292 333 380 4 14|9 219 219 284 299 305 4 10|10 274 274 274 319 360 4 11|11 258 258 258 295 306 4 13|12 340 340 420 480 500 5 3|13 390 390 390 466 505 5 15|14 281 281 281 355 400 4 5|15 282 282 282 331 372 4 7|16 311 311 311 357 402 4 1|17 126 126 126 144 155 3 17|18 260 260 320 358 430 4 9"""
TEES=('orange','red','blue','yellow','white')
GUIDE={};WALL=[];DITCH=[];OOB=[];SPOT=[];VIA={}
SMALL=60                              # tees drawn smaller than this, m2, are made 2 m wider all round, to have room for a player
TOL=20                                # a tee this close to the card's length is used as it lies
# Lines of play from the club's course guide of 2025: the map has an older order of the holes.
LINES={
 1:[(-505,352),(-370,200)],
 2:[(-90,40),(55,0),(190,-45),(232,-128),(335,-122)],
 3:[(327,-173),(480,-112),(631,-78)],
 4:[(662,-64),(770,-127)],
 5:[(735,-170),(500,-185),(330,-222),(200,-208)],
 6:[(244,-328),(100,-227),(56,-164),(-72,-132)],
 7:[(-13,-86),(150,-171)],
 8:[(201,-135),(49,-50),(-71,-3),(-144,7)],
 9:[(-303,212),(-385,345),(-430,468)],
 10:[(-582,233),(-445,37),(-405,-75)],
 11:[(-375,-197),(-480,-389),(-500,-471)],
 12:[(-479,-512),(-336,-324),(-219,-246),(-216,-121)],
 13:[(-227,-292),(-20,-315),(150,-400),(231,-442)],
 14:[(261,-285),(450,-258),(659,-249)],
 15:[(647,-326),(450,-322),(298,-418)],
 16:[(254,-393),(55,-275),(-94,-201)],
 17:[(-117,-152),(-216,-31)],
 18:[(-328,-113),(-400,120),(-440,200),(-527,256)],
}
# ---- off Lantmateriet's map, where OpenStreetMap has nothing ----
DRAWN={
 'pond':[
  [(741.0,-115.5),(737.0,-116.5),(733.0,-121.5),(733.5,-132.5),(736.5,-141.5),(743.5,-149.5),(751.5,-155.5),(759.5,-159.0),(767.0,-158.0),(770.0,-155.0),(772.0,-150.0),(770.5,-143.5),(750.0,-127.5),(746.5,-123.0),(745.5,-118.5)],
  [(506.0,-214.5),(501.0,-216.0),(498.0,-219.0),(496.0,-223.0),(496.0,-226.0),(506.5,-235.0),(515.5,-236.5),(531.0,-236.5),(546.5,-234.5),(558.0,-226.0),(556.5,-221.5),(548.5,-216.5),(535.0,-217.5),(519.0,-225.5),(514.5,-225.5),(512.0,-223.0),(510.0,-217.0)],
 ],
}
