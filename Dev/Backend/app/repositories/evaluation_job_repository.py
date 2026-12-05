"""Evaluation-job repository contract and in-memory implementation."""

from logging import getLogger
from threading import RLock
from typing import Protocol

from app.models.entities import EvaluationJob

logger = getLogger(__name__)


class EvaluationJobRepository(Protocol):
    """Read/write contract for evaluation jobs.

    Use: Persists batch job summaries for polling.
    Input: Job instances or ids.
    Return: Jobs or None.
    """

    def save(self, job: EvaluationJob) -> EvaluationJob:
        """Insert or replace a job.

        Use: Store the batch evaluation outcome.
        Input: job (EvaluationJob).
        Return: The stored job.
        """

    def get(self, job_id: str) -> EvaluationJob | None:
        """Fetch one job.

        Use: Backs the job polling endpoint.
        Input: job_id (str).
        Return: EvaluationJob or None.
        """


class InMemoryEvaluationJobRepository:
    """Thread-safe in-memory evaluation-job repository.

    Use: Keeps jobs for the process lifetime (POC only).
    Input: No initial data.
    Return: Repository instance.
    """

    def __init__(self) -> None:
        """Create an empty job store.

        Use: Initialises the index and lock.
        Input: None.
        Return: None.
        """

        try:
            self._items: dict[str, EvaluationJob] = {}
            self._lock = RLock()
        except Exception as exc:
            logger.exception("Failed to initialise evaluation-job repository")
            raise RuntimeError(
                "Failed to initialise evaluation-job repository"
            ) from exc

    def save(self, job: EvaluationJob) -> EvaluationJob:
        """Insert or replace a job.

        Use: Store the batch evaluation outcome.
        Input: job (EvaluationJob).
        Return: The stored job.
        """

        try:
            with self._lock:
                self._items[job.job_id] = job
                return job
        except Exception as exc:
            logger.exception("Failed to store evaluation job %s", job.job_id)
            raise RuntimeError(f"Failed to store evaluation job {job.job_id}") from exc

    def get(self, job_id: str) -> EvaluationJob | None:
        """Fetch one job.

        Use: Backs the job polling endpoint.
        Input: job_id (str).
        Return: EvaluationJob or None.
        """

        try:
            with self._lock:
                return self._items.get(job_id)
        except Exception as exc:
            logger.exception("Failed to fetch evaluation job %s", job_id)
            raise RuntimeError(f"Failed to fetch evaluation job {job_id}") from exc
