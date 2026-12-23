# CurveOrder-43K

**A benchmark for point ordering and open planar curve reconstruction**

[Explore 12 interactive examples](https://ahtwq.github.io/curveorder-43k/#examples) · [Download v1.0.0](https://github.com/ahtwq/curveorder-43k/releases/tag/v1.0.0) · [Evaluation protocol](https://ahtwq.github.io/curveorder-43k/#evaluation) · [中文说明](#中文说明)

CurveOrder-43K pairs 43,000 unordered 2D point sets with reference permutations, corresponding clean points and densely sampled noise-free curves. Each example contains one open planar curve without self-intersections or additional outliers. The two forms of ground truth allow separate evaluation of point ordering and geometric reconstruction.

Eight training families cover smooth profiles, sharp turns, oscillations and nearby branches. Six sampling schemes vary point density or introduce gaps. Three out-of-distribution (OOD) tests change the curve family, the number of points or the noise level independently.

## Download

[Try the 12-example JSON archive](docs/assets/curveorder-43k-preview.zip) for a quick inspection. Its examples come from the test splits. Exclude them from training and model selection.

| Split | Curves | Points per curve | Description |
| --- | ---: | ---: | --- |
| [Training](https://github.com/ahtwq/curveorder-43k/releases/download/v1.0.0/curveorder-43k-train.zip) | 40,000 | 100–128 | 1,250 curves per family and noise level |
| [Validation](https://github.com/ahtwq/curveorder-43k/releases/download/v1.0.0/curveorder-43k-val.zip) | 1,000 | 100–128 | Model selection |
| [Test](https://github.com/ahtwq/curveorder-43k/releases/download/v1.0.0/curveorder-43k-test.zip) | 1,000 | 100–128 | In-distribution evaluation |
| [OOD family](https://github.com/ahtwq/curveorder-43k/releases/download/v1.0.0/curveorder-43k-ood_family.zip) | 300 | 100–128 | Piecewise linear curves |
| [OOD size](https://github.com/ahtwq/curveorder-43k/releases/download/v1.0.0/curveorder-43k-ood_size.zip) | 300 | 150–500 | Larger point sets |
| [OOD noise](https://github.com/ahtwq/curveorder-43k/releases/download/v1.0.0/curveorder-43k-ood_noise.zip) | 400 | 100–128 | One uniform draw per stratum over [0.5, 1] |

Standard nominal noise ratios are 0, 0.1, 0.25 and 0.5. The ratio scales the median spacing between consecutive clean points. Clipping or resampling can change the realized noise level. Both quantities are recorded in the metadata.

[ZIP checksums](docs/assets/SHA256SUMS.txt) · [Original generation manifest](docs/assets/source-manifest.json) · [Data audit](docs/assets/data-audit.json)

## Read a split

Extract each ZIP to a separate directory. With Python 3 and NumPy, run the following from the directory containing `inputs.npz`, `labels.npz`, `metadata.jsonl` and [load_curve.py](load_curve.py).

```python
from load_curve import iter_curves

row = next(iter_curves(".", labels=True))
points = row["points"]
ordered = points[row["order"]]
reference = row["clean_dense"]
print(row["id"], points.shape, reference.shape)
```

- For prediction, use only `points`. Calling `iter_curves(".")` skips the labels and metadata.
- `point_offsets` indexes the variable-length observations, permutations and clean points. The zero-based `order` applies within a single example. A global reversal is equivalent.
- `dense_offsets` indexes the dense reference curves. Most have 2,000 points. Hairpin bends have 1,498 or 1,996.
- Start with the test split. The loader reads all requested arrays of a split into memory.

## Evaluation

Keep model weights fixed across all four test sets and report them separately. Measure adjacency F1, exact order recovery up to reversal, and bidirectional RMS relative to the input bounding-box diagonal. Report self-intersections separately for the ordered polyline and the fitted spline.

## Citation and license

Include the dataset name, release version and permanent version URL in citations. No dataset or project code license has been specified. Font licenses for Inter and Manrope are included in [docs/assets/fonts](docs/assets/fonts/).

## 中文说明

CurveOrder-43K 包含 43,000 条合成平面开放曲线。每条样本提供无序观测点、真实点序、对应的无噪点和稠密无噪参考曲线，可分别评价点序恢复与曲线重建精度。

[数据集主页](https://ahtwq.github.io/curveorder-43k/) 支持中英文切换。[下载页面](https://github.com/ahtwq/curveorder-43k/releases/tag/v1.0.0) 提供六个互不重叠的数据划分、12 条预览算例及 ZIP 校验清单。将各划分解压到独立目录，在其中运行 `python load_curve.py` 即可检查首条记录。请使用验证集选择模型，固定权重并分别报告四组测试结果。
