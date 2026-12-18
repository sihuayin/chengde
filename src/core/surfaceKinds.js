// These material indices are shared with solidF in environment/shaders.js.
export const roofTile=14
export const architecturalLight=15
export const limewash=16
export const stationGlass=17
export const grayBrick=18

export function hasSurfaceCoordinates(kind){
 return kind===1||kind===2||kind===6||kind===10||kind===roofTile||kind===stationGlass||kind===carving||kind===gateInscription||kind===lattice||kind===silkWindow||kind===historicTile||kind===decoratedEnamel||kind===courtBrick||kind===lacquerRelief||kind===bridgeFlag||kind===gardenRock||kind===westRockSurface||kind===jinshanPainting||kind===jinshanPane
}

// Enclosed surfaces have a diffuse skylight component and stay dry under the roof.
export const nanmu=19, courtyard=20, carving=21, chamberWood=22, chamberStone=23,
 brocade=24, brass=25, silkWindow=26, enamel=27, lattice=28, gateInscription=29

// Beam textures run with the length of the timber.
export const beamX=30, beamZ=31, chamberBeamX=32, chamberBeamZ=33,
 cutStone=34, historicTile=35, decoratedEnamel=36, chamberFloor=37

// Irregular courtyard pavers, exposed soil and water-stained stone.
export const courtBrick=38,courtSoil=39,waterlineStone=40

// Dark carved screen, distinct from the gilded plaque and embroidered textiles.
export const lacquerRelief=41

// Exterior finishes used on the palace, covered bridge and lake-side stonework.
export const paintedPost=42, paintedBracket=43, dressedFoundation=44, stoneCoping=45,
 bridgeFlag=46, bankMasonry=47
export const gardenRock=48
export const jinshanPainting=49
export const jinshanPane=50
// Round timber columns share lacquer with the square frames, but use radial
// shading normals. The mesh, positions and static batching remain unchanged.
export const roundLacquerPost=51

// Authored western rock sector uses arc-length/height surface coordinates.
export const westRockSurface=52
