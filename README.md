# Animal Studio

Make a furry cat, rabbit or dog in your browser. Pick one to start from, move the sliders, choose a mood, and watch it walk, run, sit and wash itself.

![The studio, with a cat sitting on a street at night](docs/studio.jpg)

![A cat, a rabbit and a corgi running](docs/running.gif)

All thirty of these come from three bodies, one for each kind of animal. Everything else is settings.

![Eight cats, eight rabbits and fourteen dogs](docs/animals.jpg)

## Run it

There is nothing to build or install. The page only needs a small web server, because browsers do not load modules from a plain file.

```
git clone https://github.com/eaziym/animal-studio.git
cd animal-studio
python3 -m http.server 8000
```

Open http://localhost:8000. Any other static server works too.

You need a browser with WebGL 2 and a reasonable graphics chip. The studio draws hundreds of thousands of hairs one by one. So far it has been tested in Chrome on a Mac and nowhere else. If it fails for you, please open an issue and say which browser and machine.

It is a big download: about 90 MB, or 220 MB once it is unpacked. The page loads the cats first, and the rabbits and dogs when you click them.

## What you can change

- **Shape:** skull, muzzle, cheeks, ears, eyes, body, legs, tail, age and size. Kittens, puppies and baby rabbits are the same bodies made young.
- **Coat:** length, fluff, colours and markings, such as points, tabby, tuxedo, saddle, spots and brindle.
- **Face:** ready-made moods, or your own from the lids, ears, mouth and tongue.
- **Movement:** nine moves for cats, seven for rabbits and fourteen for dogs.
- **Light:** a lantern-lit street, or one of three other lights.

**Save** keeps an animal in your browser. **Picture** downloads what you see at twice the screen's sharpness. Nothing you make is sent anywhere.

## How it works

Plain JavaScript and WebGL 2, with no framework or 3D library.

| File in `src/` | What it does |
|---|---|
| `studio.js` | The page: sliders, camera, undo, saving |
| `page-cat.js`, `page-rabbit.js`, `page-dog.js` | The presets, moods and sliders of each animal. **Start here to add a breed or a coat.** |
| `cat.js`, `rabbit.js`, `dog.js` | Turn one settings object into skin, hair and eyes |
| `draw.js` | Draws the skin and the hair |
| `poses.js`, `bunposes.js`, `dogposes.js` | The moves, fitted to whatever proportions you chose |
| `hound.js` | Works out every step a dog takes |
| `bend.js` | Hanging ears |

Each slider is a measured movement of every point on the body, stored in `data/`. The hair stands on the moved skin and is combed again. While you drag, only part of the coat follows. The rest catches up when you let go.

## Not here yet

- **Export to GLB or another 3D format.** You can take pictures, but not the model.
- **The tools that turn a new base body into a new kind of animal.** They still need tidying.
- **The offline render with the full coat.** It needs Blender, and it too needs tidying.
- Flat-faced and curly-haired dogs. The greyhound is the weakest likeness.

The studio grew out of a game about a cat, so some comments mention "the game" or "the story".

## Licences and credits

- **The code** is under the [MIT licence](LICENSE).
- **The three base bodies** were generated with [Tripo](https://www.tripo3d.ai) and are not covered by it. Read [MODELS.md](MODELS.md) before you use them in something of your own, above all if you plan to sell it.
- **[Shibati](https://github.com/magicgh/shibati)** by magicgh, MIT: the street behind the animals is a view of its town, and `hound.js` contains some of its code. See [LICENSE-SHIBATI.txt](LICENSE-SHIBATI.txt).
- **The dogs' gallop** follows Eadweard Muybridge's photographs of a running dog, plate 707, 1887.
- **Wick's face** is shaded from measurements of a real cat. Only the numbers are here, not the photographs.
