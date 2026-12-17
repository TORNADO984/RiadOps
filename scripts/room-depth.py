"""Optional offline depth preprocessing. The web app only needs the resulting grids.

Use torch, transformers, safetensors, Pillow and NumPy. Download config.json and
model.safetensors from depth-anything/Depth-Anything-V2-Small-hf to artifacts/
as depth-config.json and depth-model.safetensors, then run from the repo root.
"""
from pathlib import Path
import numpy as np
import torch
from torch.nn import functional as F
from safetensors.torch import load_file
from PIL import Image
from transformers import DepthAnythingConfig, DepthAnythingForDepthEstimation

torch.set_num_threads(4)
model = DepthAnythingForDepthEstimation(
    DepthAnythingConfig.from_json_file("artifacts/depth-config.json")
)
model.load_state_dict(load_file("artifacts/depth-model.safetensors"))
model.eval()
root = Path("public/nour")
out = root / "depth"
out.mkdir(exist_ok=True)
mean = torch.tensor([0.485, 0.456, 0.406])[:, None, None]
std = torch.tensor([0.229, 0.224, 0.225])[:, None, None]


@torch.inference_mode()
def estimate(path, name):
    with Image.open(root / (path + ".webp")) as photo:
        pixels = torch.from_numpy(np.array(photo.convert("RGB"))).float()
    x = pixels.permute(2, 0, 1).unsqueeze(0) / 255
    x = F.interpolate(x, (378, 756), mode="bilinear", antialias=True)
    # Horizontal wrap padding ensures the model sees both sides of the seam.
    x = F.pad((x - mean) / std, (42, 42, 0, 0), mode="circular")
    disparity = model(pixel_values=x).predicted_depth[:, None, :, 42:-42]
    grid = F.interpolate(disparity, (96, 192), mode="bilinear", antialias=True)
    grid = F.avg_pool2d(F.pad(grid, (2, 2, 0, 0), mode="circular"),
                        5, stride=1, padding=(2, 0), count_include_pad=False)
    lo, hi = torch.quantile(grid, torch.tensor([0.02, 0.98]))
    relative = ((grid - lo) / (hi - lo).clamp_min(1e-6)).clamp(0, 1)
    assert relative.shape == (1, 1, 96, 192) and torch.isfinite(relative).all()
    (relative * 255).round().byte().numpy().tofile(out / (name + ".bin"))


for n in [106] + [i for i in range(101, 113) if i != 106]:
    estimate(f"tour/{n}", str(n))
    estimate(f"night/{n}", f"{n}-night")
    for i in range(1, 5):
        estimate(f"spaces/{n}-{i}", f"{n}-{i}")
    print(n, flush=True)
