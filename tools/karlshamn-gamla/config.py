# Karlshamns Golfklubb, Gamla banan: what the general builder (../course.py) needs to know.
NAME='Karlshamns Golfklubb, Gamla banan';VAR='KARLSHAMN_GAMLA';OUT='karlshamngamla.js'
LA,LO=56.2124,14.7621                 # origin of the metre grid
HX,HY=500,600                         # half width and half height of the area, m
BBOX=(14.7535,56.2066,14.7707,56.2182)
RING=['196768188']                    # OpenStreetMap way: the paved road. The club's rules make its edge the boundary
OOBGAP=11
# hole, metres from the orange, red, blue, yellow and white tee, par, stroke index: from the club's hole guide
CARD="""1 342 403 455 477 489 5 13|2 234 280 349 357 381 4 5|3 209 305 305 332 346 4 9|4 224 266 328 347 361 4 3|5 123 123 138 138 158 3 17|6 219 274 274 332 355 4 7|7 335 393 461 491 507 5 1|8 259 286 298 298 302 4 11|9 103 103 140 140 146 3 15|10 196 252 296 296 311 4 14|11 195 239 292 312 322 4 4|12 120 150 150 174 193 3 12|13 213 283 323 323 342 4 2|14 305 374 374 445 466 5 10|15 135 135 135 150 167 3 18|16 236 284 306 306 362 4 8|17 313 388 446 446 493 5 16|18 193 272 316 316 334 4 6"""
TEES=('orange','red','blue','yellow','white')
GUIDE={};WALL=[];DITCH=[];OOB=[];SPOT=[];VIA={}
