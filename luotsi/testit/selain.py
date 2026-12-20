"""Run Keissi tests from the previous location."""
from pathlib import Path
import runpy
runpy.run_path(str(Path(__file__).resolve().parents[2] / "keissi" / "testit" / "selain.py"), run_name="__main__")
