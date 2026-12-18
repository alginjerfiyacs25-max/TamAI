from pydantic import BaseModel, Field, ConfigDict

class VocabularyCreate(BaseModel):
    spoken_form: str = Field(min_length=1, max_length=255)
    canonical_form: str = Field(min_length=1, max_length=255)
    category: str = Field(default="general", max_length=80)
    region: str | None = Field(default=None, max_length=120)
    approved: bool = True

class VocabularyOut(VocabularyCreate):
    id: int
    model_config = ConfigDict(from_attributes=True)

class CorrectRequest(BaseModel):
    text: str = Field(min_length=1, max_length=20000)

class CorrectResponse(BaseModel):
    original_text: str
    corrected_text: str
    applied_corrections: list[dict]

class TranscriptionCreate(BaseModel):
    language: str = "ta-IN"
    original_text: str = Field(min_length=1, max_length=20000)
    corrected_text: str = Field(min_length=1, max_length=20000)

class TranscriptionOut(BaseModel):
    id: int
    language: str
    original_text: str
    corrected_text: str
    model_config = ConfigDict(from_attributes=True)
