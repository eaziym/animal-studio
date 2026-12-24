# Animal Studio

Make a furry cat, rabbit or dog in your browser. Pick one to start from, move the sliders, choose a mood, and watch it walk, run, sit and wash itself. Then take it with you as a 3D file.

**[Try it in your browser](https://eaziym.github.io/animal-studio/)**. The first visit downloads about 40 MB.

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

**Save** keeps an animal in your browser. **Picture** downloads what you see at twice the screen's sharpness. **3D model** downloads the animal as a GLB file. Nothing you make is sent anywhere.

## The 3D file

![A cat, a rabbit and a dog, exported and rendered in Blender](docs/export.jpg)

These three were exported from the studio and rendered in Blender, with nothing changed but the lights. A file holds:

- the skin, eyes, scarf and fur, coloured by their points, so there are no textures to lose
- a skeleton with plain names, such as `upper_arm_L` and `tail_2`. Left and right are the animal's own
- every move as its own clip. All of them loop
- shape keys for sitting, standing up and blinking, which the clips already use

| Fur | Hairs | Triangles | File |
|---|---|---|---|
| None | 0 | 10,000 to 50,000 | 1 to 5 MB |
| Light | 40,000 | 130,000 to 170,000 | 16 to 19 MB |
| Thick | 150,000 | about 500,000 | 50 to 65 MB |

**This pose** leaves out the skeleton and the clips and saves one frozen moment, which is handy for a still picture.

Some things only the studio can do, so they are not in the file: hair that turns to face the camera and sways, the full coat of up to half a million hairs, and a scarf that flies as the cat runs. In the file the scarf simply moves with the body.

Clips that travel, such as Walk and Run, stay on the spot. Their speed is in each clip's `extras` as `metresPerSecond`. Bones ending in `_stretch` and `_skin` carry the small stretches of the skin. Pose the others and leave those alone.

The files pass the Khronos glTF validator without errors or warnings, and have been opened in Blender 5.1 and three.js. They have not been tried in Unity, Godot or Unreal yet.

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
| `export.js` | Writes the GLB file |

Each slider is a measured movement of every point on the body, stored in `data/`. The hair stands on the moved skin and is combed again. While you drag, only part of the coat follows. The rest catches up when you let go.

## Not here yet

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
