from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text, func
from .database import Base

class Vocabulary(Base):
    __tablename__ = "tamil_vocabulary"

    id = Column(Integer, primary_key=True, index=True)
    spoken_form = Column(String(255), nullable=False, index=True)
    canonical_form = Column(String(255), nullable=False, index=True)
    category = Column(String(80), nullable=False, default="general")
    region = Column(String(120), nullable=True)
    approved = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Transcription(Base):
    __tablename__ = "transcriptions"

    id = Column(Integer, primary_key=True, index=True)
    language = Column(String(20), nullable=False, default="ta-IN")
    original_text = Column(Text, nullable=False)
    corrected_text = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
