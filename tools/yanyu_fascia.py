"""Mitred gallery courses, in the tower's local metre coordinates."""
import math


def build_fascia(swatches, facade, loft, facing_block):
    # Each run ends on the same diagonal plane as its neighbour, even
    # where the cap overhangs the ashlar or the moulding steps back.
    for axis in (0, 1):
        half, depth, count = (7.32, 13.96, 8) if axis else (13.96, 7.32, 15)
        for side in (-1, 1):
            def run(name, profile, finish, *, layer='shared', cuts=None, index=0, seed=0):
                first = not cuts or index == 0
                last = not cuts or index == len(cuts)-2
                a, b = cuts[index:index+2] if cuts else (-half, half)
                # Recess the two vertical arrises into the mortar bed. The
                # mitre itself has no reveal, so the corner cannot open up.
                ends = [(a, 0), (b, 0)]
                if cuts and not first:
                    ends[:1] = [(a+.004, .009), (a+.014, 0)]
                if cuts and not last:
                    ends[-1:] = [(b-.014, 0), (b-.004, .009)]
                rings, uv = [], []
                for i, (x, recess) in enumerate(ends):
                    turn = -1 if first and i == 0 else 1 if last and i == len(ends)-1 else 0
                    ring = []
                    for offset, y, t in profile:
                        v = offset-recess
                        u = x+turn*v
                        ring.append(facade(axis, side, u, y, depth+v))
                        if finish in swatches:
                            # Fold the UV strip around the arrises. Vary the
                            # crop and direction without stretching a full flag.
                            left, base, w, h = swatches[finish]
                            s = (u-a+.08)/(b-a+.16)
                            if seed % 2:
                                s = 1-s
                            uv.append((left+w*s, base+h*(.05+.116*(seed % 5)+.47*t)))
                    rings.append(ring)
                loft(name, rings, finish, layer=layer, uv=uv or None)

            # The backing is visible only in the narrow recessed joints.
            run('Mortar bed', [(-.84,5.008,0),(-.024,5.008,0),(-.024,5.482,1),
                               (-.84,5.482,1)], 'Dark soffit', layer='near')
            run('Lacquer drip', [(-.865,4.925,0),(-.079,4.925,0),(-.067,4.913,0),
                                 (-.032,4.913,0),(-.015,4.93,0),(-.015,4.985,0),
                                 (-.026,4.998,0),(-.865,4.998,0)], 'Rail lacquer')
            run('Drip highlight', [(-.017,4.966,0),(-.009,4.97,0),(-.009,4.98,0),
                                    (-.017,4.984,0)], 'Worn red edge', layer='near')
            # Keep the upper side rail seated on the same continuous cap.
            facing_block('Rail sleeper', axis, side, 0, 5.607, depth-(.695 if axis else .506),
                         13.29 if axis else 26.5, .086, .153, 'Deep red lacquer')
            for cap in (False, True):
                # Stagger short cap joints relative to the taller face panels.
                n = count+(2 if cap else 0)
                cuts = [-half]+[half*(2*i/n-1)+.062*math.sin(i*7.31+side+axis*4+cap*2)
                                for i in range(1,n)]+[half]
                for i in range(n):
                    seed = i*7+axis*13+side*4
                    delta = .003*math.sin(seed*1.72) if 0 < i < n-1 else 0
                    if cap:
                        profile = [(-.86,5.478,0),(.032,5.478,.18),(.048,5.49,.23),
                                   (.048,5.548,.45),(.034,5.561,.51),(-.17,5.566,.67),
                                   (-.86,5.566,1)]
                        finish = 'arris'
                    else:
                        profile = [(-.84,4.996,0),(-.012,4.996,.16),(delta,5.008,.19),
                                   (delta,5.449,.93),(-.012,5.462,.96),(-.84,5.462,1)]
                        finish = f'flag{seed % 6}'
                    run('Gallery coping' if cap else 'Gallery ashlar', profile, finish,
                        cuts=cuts, index=i, seed=seed, layer='near')
                # Retain the projection and shade break, omitting small joints.
                top, bottom, lip = (5.566,5.478,.048) if cap else (5.478,4.996,0)
                run('Distant gallery stone', [(-.86,bottom,0),(lip,bottom,.18),
                    (lip,top,.73),(-.86,top,1)], 'arris' if cap else 'flag0', layer='far')
