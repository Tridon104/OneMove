"""Generate the lightweight native caption face from the game's Latin Fredoka."""
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

font = TTFont('node_modules/@fontsource-variable/fredoka/files/fredoka-latin-standard-normal.woff2',
              recalcTimestamp=False)
caption = instantiateVariableFont(font, {'wght': 630, 'wdth': 100})
caption.flavor = None
caption.save('android/app/src/main/res/font/fredoka_launch.ttf')
