# MedSegHarness

**A Harness for Direct and Interactive Cardiac Segmentation with Slice and Phase Context**

[Code](https://github.com/jukieCheung/MedSegHarness) · [arXiv](https://arxiv.org/abs/2612.09594) · [PDF](https://arxiv.org/pdf/2612.09594) · [Explore four cardiac MRI examples](https://jukiecheung.github.io/MedSegHarness-overview/)

Tongxu Zhang<sup>1,2,3,*</sup>, Peng Wang<sup>1,2,*</sup>, Songze Zhang<sup>1,2</sup>, Jingyi Lyu<sup>1,2</sup>, Caizhi Liao<sup>3</sup>, Hongjian Shi<sup>1</sup>

<sup>1</sup> Guangdong Provincial Key Laboratory of Interdisciplinary Research and Application for Data Science, Beijing Normal-Hong Kong Baptist University<br>
<sup>2</sup> Hong Kong Baptist University<br>
<sup>3</sup> Shenzhen University of Advanced Technology<br>
<sup>*</sup> Equal contribution

We introduce MedSegHarness to let a vision–language model use related views of cardiac anatomy while drawing or editing a boundary on a fixed target slice.

- [Case A](https://jukiecheung.github.io/MedSegHarness-overview/#case-A) and [Case B](https://jukiecheung.github.io/MedSegHarness-overview/#case-B) compare a direct contour drawn from the target alone with one drawn after viewing a local crop and the other cardiac phase.
- [Case C](https://jukiecheung.github.io/MedSegHarness-overview/#case-C) and [Case D](https://jukiecheung.github.io/MedSegHarness-overview/#case-D) show the first and submitted MedSAM2 masks. Select a version to inspect the response to that action.

Click a Dice value to open the matching result. Scores are specific to individual left ventricular cavity targets. Within each task the examples were selected near the median positive and median negative change for GPT-6.1 Sol. They illustrate how predictions change on these four targets.

## Data and credits

The examples are derived from the [Automated Cardiac Diagnosis Challenge](https://www.creatis.insa-lyon.fr/Challenge/acdc/). Please cite O. Bernard, A. Lalande, C. Zotti, F. Cervenansky, et al. “Deep Learning Techniques for Automatic MRI Cardiac Multi-structures Segmentation and Diagnosis: Is the Problem Solved?” *IEEE Transactions on Medical Imaging* 37(11), 2514–2525 (2018). [DOI 10.1109/TMI.2018.2837502](https://doi.org/10.1109/TMI.2018.2837502).

Use the adapted ACDC panels for noncommercial scientific research under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Adaptations include grayscale display windows, cropping, display resizing, WebP encoding and overlays. Expert contours and Dice were added after inference. See the [notices](docs/NOTICE.md) for template and font credits.

This repository contains the browser viewer, four illustrated examples and [a file manifest](PUBLIC_CONTENTS.json). The viewer composes rendered image layers locally. It has no upload or inference service.

To preview, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` and open the local address in a browser.
