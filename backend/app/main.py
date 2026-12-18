from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import desc
from .database import Base, engine, get_db
from . import models, schemas
from .seed import seed_vocabulary

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="MozhiAI API",
    description="Tamil speech transcription and vocabulary intelligence API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    db = next(get_db())
    try:
        seed_vocabulary(db)
    finally:
        db.close()

@app.get("/api/health")
def health():
    return {"status": "ok", "project": "MozhiAI", "version": "0.1.0"}

@app.get("/api/vocabulary", response_model=list[schemas.VocabularyOut])
def list_vocabulary(db: Session = Depends(get_db)):
    return db.query(models.Vocabulary).order_by(desc(models.Vocabulary.id)).all()

@app.post("/api/vocabulary", response_model=schemas.VocabularyOut)
def create_vocabulary(payload: schemas.VocabularyCreate, db: Session = Depends(get_db)):
    spoken = payload.spoken_form.strip()
    canonical = payload.canonical_form.strip()
    if not spoken or not canonical:
        raise HTTPException(status_code=400, detail="Both word fields are required.")
    existing = db.query(models.Vocabulary).filter(
        models.Vocabulary.spoken_form == spoken,
        models.Vocabulary.canonical_form == canonical,
    ).first()
    if existing:
        return existing
    item = models.Vocabulary(
        spoken_form=spoken,
        canonical_form=canonical,
        category=payload.category.strip() or "general",
        region=payload.region.strip() if payload.region else None,
        approved=payload.approved,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item

@app.delete("/api/vocabulary/{word_id}")
def delete_vocabulary(word_id: int, db: Session = Depends(get_db)):
    item = db.query(models.Vocabulary).filter(models.Vocabulary.id == word_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Vocabulary entry not found.")
    db.delete(item)
    db.commit()
    return {"deleted": True, "id": word_id}

@app.post("/api/correct", response_model=schemas.CorrectResponse)
def correct_text(payload: schemas.CorrectRequest, db: Session = Depends(get_db)):
    original = payload.text.strip()
    corrected = original
    applied = []

    entries = db.query(models.Vocabulary).filter(
        models.Vocabulary.approved == True
    ).all()

    # Longest phrase first, so a multi-word entry wins over a shorter substring.
    entries.sort(key=lambda item: len(item.spoken_form), reverse=True)

    for item in entries:
        if item.spoken_form and item.spoken_form in corrected:
            corrected = corrected.replace(item.spoken_form, item.canonical_form)
            if item.spoken_form != item.canonical_form:
                applied.append({
                    "from": item.spoken_form,
                    "to": item.canonical_form,
                    "category": item.category,
                })

    return {
        "original_text": original,
        "corrected_text": corrected,
        "applied_corrections": applied,
    }

@app.post("/api/transcriptions", response_model=schemas.TranscriptionOut)
def save_transcription(payload: schemas.TranscriptionCreate, db: Session = Depends(get_db)):
    item = models.Transcription(
        language=payload.language,
        original_text=payload.original_text,
        corrected_text=payload.corrected_text,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item

@app.get("/api/transcriptions", response_model=list[schemas.TranscriptionOut])
def list_transcriptions(db: Session = Depends(get_db)):
    return db.query(models.Transcription).order_by(
        desc(models.Transcription.id)
    ).limit(50).all()
