"""FastAPI controller exposing the AI evaluation endpoints."""

from logging import getLogger
from typing import Annotated

from fastapi import APIRouter, Depends, Path, status

from app.dependencies import get_ai_service
from app.errors import AppError, InternalError
from app.models.entities import AnswerSheetDetail, AnswerSheetSummary, EvaluationJob
from app.schemas import SuccessEnvelope
from app.services import AIEvaluationService

logger = getLogger(__name__)

router = APIRouter(tags=["AI Evaluation"])

ServiceDep = Annotated[AIEvaluationService, Depends(get_ai_service)]


@router.post(
    "/examinations/{exam_id}/evaluate",
    response_model=SuccessEnvelope[EvaluationJob],
    status_code=status.HTTP_202_ACCEPTED,
    operation_id="evaluateExaminationBatch",
    summary="Evaluate all pending sheets",
)
def evaluate_examination_batch(
    exam_id: Annotated[
        str, Path(description="Examination identifier, e.g. EXM-3001.")
    ],
    service: ServiceDep,
) -> SuccessEnvelope[EvaluationJob]:
    """Run the AI agent across an examination's eligible sheets.

    Use: Batch AI entry point after bulk upload.
    Input: exam_id (str), injected service.
    Return: SuccessEnvelope[EvaluationJob] (HTTP 202).
    """

    try:
        job = service.evaluate_examination(exam_id)
        return SuccessEnvelope[EvaluationJob](data=job)
    except AppError:
        raise
    except Exception as exc:
        logger.exception("Batch evaluation controller failed for %s", exam_id)
        raise InternalError(
            f"Batch evaluation failed for examination {exam_id}."
        ) from exc


@router.post(
    "/answer-sheets/{sheet_id}/evaluate",
    response_model=SuccessEnvelope[AnswerSheetSummary],
    status_code=status.HTTP_202_ACCEPTED,
    operation_id="evaluateAnswerSheet",
    summary="Run AI evaluation (single PDF)",
)
def evaluate_answer_sheet(
    sheet_id: Annotated[str, Path(description="Answer-sheet identifier, e.g. SHT-5001.")],
    service: ServiceDep,
) -> SuccessEnvelope[AnswerSheetSummary]:
    """Run the AI agent for one answer-sheet PDF.

    Use: Single-PDF AI entry point.
    Input: sheet_id (str), injected service.
    Return: SuccessEnvelope[AnswerSheetSummary] (HTTP 202).
    """

    try:
        sheet = service.evaluate_sheet(sheet_id)
        return SuccessEnvelope[AnswerSheetSummary](data=sheet)
    except AppError:
        raise
    except Exception as exc:
        logger.exception("Single evaluation controller failed for %s", sheet_id)
        raise InternalError(f"Evaluation failed for sheet {sheet_id}.") from exc


@router.post(
    "/answer-sheets/{sheet_id}/retry-validation",
    response_model=SuccessEnvelope[AnswerSheetSummary],
    status_code=status.HTTP_202_ACCEPTED,
    operation_id="retrySheetValidation",
    summary="Retry document / PII validation",
)
def retry_sheet_validation(
    sheet_id: Annotated[str, Path(description="Answer-sheet identifier, e.g. SHT-5003.")],
    service: ServiceDep,
) -> SuccessEnvelope[AnswerSheetSummary]:
    """Re-run PII validation for an escalated sheet.

    Use: Staff retry after confirming student details.
    Input: sheet_id (str), injected service.
    Return: SuccessEnvelope[AnswerSheetSummary] (HTTP 202).
    """

    try:
        sheet = service.retry_validation(sheet_id)
        return SuccessEnvelope[AnswerSheetSummary](data=sheet)
    except AppError:
        raise
    except Exception as exc:
        logger.exception("Retry validation controller failed for %s", sheet_id)
        raise InternalError(
            f"Validation retry failed for sheet {sheet_id}."
        ) from exc


@router.get(
    "/answer-sheets/{sheet_id}",
    response_model=SuccessEnvelope[AnswerSheetDetail],
    operation_id="getAnswerSheet",
    summary="Get answer sheet",
)
def get_answer_sheet(
    sheet_id: Annotated[str, Path(description="Answer-sheet identifier, e.g. SHT-5001.")],
    service: ServiceDep,
) -> SuccessEnvelope[AnswerSheetDetail]:
    """Fetch an answer sheet for status polling.

    Use: Follow AI transitions without exposing raw answers/PII.
    Input: sheet_id (str), injected service.
    Return: SuccessEnvelope[AnswerSheetDetail].
    """

    try:
        sheet = service.get_sheet(sheet_id)
        return SuccessEnvelope[AnswerSheetDetail](data=sheet.to_detail())
    except AppError:
        raise
    except Exception as exc:
        logger.exception("Get answer sheet controller failed for %s", sheet_id)
        raise InternalError(f"Failed to fetch sheet {sheet_id}.") from exc


@router.get(
    "/ai/evaluation-jobs/{job_id}",
    response_model=SuccessEnvelope[EvaluationJob],
    operation_id="getEvaluationJob",
    summary="Get AI evaluation job",
)
def get_evaluation_job(
    job_id: Annotated[str, Path(description="Evaluation job id, e.g. EVAL-7c1f.")],
    service: ServiceDep,
) -> SuccessEnvelope[EvaluationJob]:
    """Fetch a batch AI evaluation job.

    Use: Poll the job id returned by the batch endpoint.
    Input: job_id (str), injected service.
    Return: SuccessEnvelope[EvaluationJob].
    """

    try:
        job = service.get_job(job_id)
        return SuccessEnvelope[EvaluationJob](data=job)
    except AppError:
        raise
    except Exception as exc:
        logger.exception("Get evaluation job controller failed for %s", job_id)
        raise InternalError(f"Failed to fetch job {job_id}.") from exc
