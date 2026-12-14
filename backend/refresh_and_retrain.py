#!/usr/bin/env python3
"""
Scheduled / CLI Mandi Ingestion & Safe Model Retraining Job.
Separates data refresh from model retraining and promotes models only after chronological validation.
Run: python -m backend.refresh_and_retrain --retrain
"""

from __future__ import annotations

import argparse
import json
import os
import sys

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(CURRENT_DIR, ".env"))
except ImportError:
    pass

from mandi_service import PersistentMandiService
from predictor import (
    DEFAULT_BUNDLE_PATH,
    DEFAULT_METADATA_PATH,
    train_and_evaluate_horizons,
)


def main() -> int:
    parser = argparse.ArgumentParser(description="KisanMarket AI Mandi Data Refresh & Model Retraining")
    parser.add_argument("--state", default="Maharashtra", help="Optional state filter for live provider")
    parser.add_argument("--commodity", default="", help="Optional commodity filter for live provider")
    parser.add_argument("--skip-fetch", action="store_true", help="Skip live API fetch and only sync CSV / retrain")
    parser.add_argument("--retrain", action="store_true", help="Run chronological training & validation")
    args = parser.parse_args()

    db_path = os.path.join(CURRENT_DIR, "kisanmarket.db")
    csv_path = os.path.join(CURRENT_DIR, "mandi_data.csv")

    mandi_service = PersistentMandiService(db_path=db_path, csv_path=csv_path)

    refresh_result = {"status": "skipped_by_flag"}
    if not args.skip_fetch:
        refresh_result = mandi_service.refresh_from_live_provider(
            state=args.state or None,
            commodity=args.commodity or None,
        )

    freshness = mandi_service.get_system_freshness()
    retrain_result = None
    if args.retrain:
        rows = mandi_service.get_all_dataframe_rows()
        retrain_result = train_and_evaluate_horizons(
            rows,
            bundle_path=DEFAULT_BUNDLE_PATH,
            metadata_path=DEFAULT_METADATA_PATH,
        )

    print(
        json.dumps(
            {
                "refresh_result": refresh_result,
                "system_freshness": freshness,
                "retrain_result": retrain_result,
            },
            indent=2,
            default=str,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
