"""Read CurveOrder-43K. Extract one split ZIP first. Requires NumPy."""
from pathlib import Path
import json
import numpy as np


def iter_curves(folder, labels=False):
    """Yield observations in file order. Use labels=True only for training/evaluation."""
    folder = Path(folder)
    with np.load(folder / "inputs.npz", allow_pickle=False) as data:
        ids, points, offsets = data["ids"], data["points"], data["point_offsets"]
    if labels:
        with np.load(folder / "labels.npz", allow_pickle=False) as data:
            order, clean = data["order"], data["clean_ordered"]
            dense, bounds = data["clean_dense"], data["dense_offsets"]
        with (folder / "metadata.jsonl").open(encoding="utf8") as f:
            metadata = [json.loads(line) for line in f]
    for i, seed in enumerate(ids):
        sl = slice(*offsets[i:i+2])
        row = {"id": int(seed), "points": points[sl]}
        if labels:
            assert metadata[i]["id"] == int(seed)
            row.update(order=order[sl], clean_ordered=clean[sl],
                       clean_dense=dense[slice(*bounds[i:i+2])], meta=metadata[i])
        yield row


if __name__ == "__main__":
    import sys
    row = next(iter_curves(sys.argv[1] if len(sys.argv) > 1 else ".", labels=True))
    print(row["id"], row["points"].shape, row["clean_dense"].shape)
    print("First three observations in reference order")
    print(row["points"][row["order"]][:3])
