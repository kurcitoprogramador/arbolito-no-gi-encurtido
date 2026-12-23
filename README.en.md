<div align="center">

<img src="docs/img/banner.svg" alt="Arbolito No-Gi Encurtido: a decision tree inside a pickle jar" width="100%">

# Arbolito No-Gi Encurtido

*"Little pickled No-Gi tree"*

**An interactive decision graph for No-Gi grappling, with 3D motion, video study and statistics from ADCC competition.**

[**Open the app**](https://kurcitoprogramador.github.io/arbolito-no-gi-encurtido/) &nbsp;·&nbsp; [Statistical methods](docs/statistical-methods.md) &nbsp;·&nbsp; [Technique glossary](docs/glossary.md) &nbsp;·&nbsp; [Español](README.md)

<a href="https://kurcitoprogramador.github.io/arbolito-no-gi-encurtido/"><img src="docs/img/derribos.png" alt="Takedown chapter: the bodylock route highlighted on the tree, next to its 3D animation" width="100%"></a>

</div>

## Overview

Grappling is a sequence of decisions under resistance. This project models it as a **directed graph**: each node is a position, each edge is an action, and the opponent's reactions are edges too. Choose a position and you see the available attacks, the likely counters and where each one leads.

It is built for white belts, uses the ADCC ruleset as its reference and runs in the browser. The interface is in Spanish, with technique names in English.

| Positions | Actions | Annotated videos | Photos | Sources |
|:---:|:---:|:---:|:---:|:---:|
| <!-- m:nodos -->29<!-- /m --> | <!-- m:acciones -->124<!-- /m --> | <!-- m:videos -->73<!-- /m --> | <!-- m:fotos -->23<!-- /m --> | <!-- m:fuentes -->61<!-- /m --> |

## What it covers

Techniques are listed with their English name and, where an established one exists, their Japanese name. The full list is in the [glossary](docs/glossary.md).

| Phase | Examples |
|---|---|
| **Standing** (*tachi-waza*, 立技) | Single leg (*kuchiki taoshi*), double leg (*morote gari*), inner thigh throw (*uchi mata*) |
| **Foot sweeps** (*ashi-waza*, 足技) | Advancing foot sweep (*de ashi barai*), small inner reap (*kouchi gari*), small outer reap (*kosoto gari*) |
| **Ground** (*ne-waza*, 寝技) | Side control (*yoko shiho gatame*), mount (*tate shiho gatame*), turtle (*kame*) |
| **Chokes** (*shime-waza*, 絞技) | Rear naked choke (*hadaka jime*), guillotine (*mae hadaka jime*), triangle (*sankaku jime*) |
| **Joint locks** (*kansetsu-waza*, 関節技) | Armbar (*juji gatame*), kimura (*gyaku ude garami*), straight ankle lock (*akiresu ken gatame*) |

## Features

### Decision graph with 3D motion

Follow a route from standing to submission and watch it as one continuous animation. The viewer has free camera, slow motion, frame scrubbing and keyboard shortcuts, and its timeline shows which parts are captured motion and which are blends.

Of the <!-- m:animaciones -->124<!-- /m --> animated actions, <!-- m:reales -->103<!-- /m --> are recorded GrappleMap motion, <!-- m:interpoladas -->15<!-- /m --> are interpolated between two real positions, <!-- m:adaptadas -->3<!-- /m --> were adapted by hand and <!-- m:procedurales -->3<!-- /m --> are procedural (belly-down ankle lock, anaconda and americana). Everything that is not recorded motion says so in the app.

<img src="docs/img/arbol.png" alt="Decision graph centred on ashi garami, with the 3D viewer and the explanation" width="100%">

### Adaptive test

Questions on technique names, positions and what to do next, scheduled with spaced repetition. The test records which answers you confuse and brings those pairs back. Progress stays in your browser, or in a local file when the app is opened with `Abrir BJJ.cmd`.

<img src="docs/img/test.png" alt="Test question with a 3D animation and four options" width="100%">

### Training log and Plan A

Log successes and failures from your own sparring and compare them with elite ADCC rates; a weak prior worth four attempts keeps small samples honest. Mark the positions and actions of your game plan and the graph lists the opponent reactions you have no answer for yet.

<img src="docs/img/plan-a.png" alt="Plan A mode: the game plan highlighted on the graph and the list of unanswered opponent reactions" width="100%">

### Competition statistics

Success rates per technique with sample size, source and Wilson interval. ADCC is the reference; IBJJF No-Gi and UFC are shown for comparison.

<img src="docs/img/estadisticas.png" alt="Bar charts of ADCC takedown success rates and attempts" width="100%">

## Statistical model

Raw percentages mislead when a technique was tried only a few times. An empirical-Bayes **beta-binomial model** corrects this through *partial pooling*: each technique keeps its own evidence, and small samples are pulled towards the group average.

<img src="docs/img/modelo-bayes.svg" alt="Forest plot of takedown success rates: raw rate, posterior mean and 95% credible interval" width="100%">

| Takedown | Attempts | Raw rate | Modelled rate | 95% credible interval |
|---|---:|---:|---:|---:|
| Mat return | 42 | 59.5% | **52.3%** | 38.8% to 65.5% |
| Bodylock | 49 | 42.9% | **39.4%** | 27.4% to 52.0% |
| Duck under | 7 | 42.9% | **30.9%** | 12.2% to 53.7% |
| Double leg | 183 | 24.0% | **24.0%** | 18.2% to 30.2% |
| Uchi mata | 54 | 22.2% | **22.3%** | 13.1% to 33.2% |
| Single leg | 382 | 14.9% | **15.1%** | 11.8% to 18.8% |
| De ashi barai (foot sweep) | 81 | 7.4% | **9.2%** | 4.2% to 15.8% |

- **Bodylock beats single leg** in finishing rate with probability above 0.999, although single leg is attempted almost eight times as often.
- **Duck under looks as good as bodylock** in raw terms. With 7 attempts, the model lowers it to 30.9% and leaves a wide interval.

These figures describe elite competitors and do not predict a beginner's results. Assumptions, limitations and code: [statistical methods](docs/statistical-methods.md) and [full output](docs/modelo-bayes.md).

## Run it locally

Requires a recent version of [Node.js](https://nodejs.org) (tested with 24).

```bash
git clone https://github.com/kurcitoprogramador/arbolito-no-gi-encurtido.git
cd arbolito-no-gi-encurtido
npm install
npm run dev
```

`npm run build` validates the data and produces a single self-contained HTML file. The model needs only Python: `python scripts/modelo_bayes.py`. Architecture and data format are in the [second part of the Spanish README](README.md#2-arquitectura-datos-y-mantenimiento).

**Stack:** React, TypeScript, three.js, React Flow, Recharts, Tailwind CSS, Vite.

## Safety

This is a study aid, not a substitute for a coach. Practise under supervision, apply joint locks slowly and release as soon as your partner taps.

## License

Original code and text are under the [MIT License](LICENSE). Third-party material keeps its own terms: photographs from Wikimedia Commons (public domain, CC BY and CC BY-SA) are credited in [CREDITOS.md](CREDITOS.md), motion data derives from [GrappleMap](https://github.com/Eelis/GrappleMap) (public domain), and videos belong to their channels and play through YouTube.

Independent project, not affiliated with ADCC, IBJJF, UFC or any linked channel.
