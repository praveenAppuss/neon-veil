from __future__ import annotations

import logging
import sys


def configure_logging(debug: bool = True) -> logging.Logger:
    """Configures structured console logging for development and production."""
    level = logging.DEBUG if debug else logging.INFO
    logging.basicConfig(
        level=level,
        format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        handlers=[logging.StreamHandler(sys.stdout)],
        force=True,
    )
    if not debug:
        logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)
        logging.getLogger("httpx").setLevel(logging.WARNING)
    logger = logging.getLogger("neon_veil.api")
    logger.setLevel(level)
    return logger
