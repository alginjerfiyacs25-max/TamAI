from sqlalchemy.orm import Session
from .models import Vocabulary

# Starter examples only. Verify every regional/place-name spelling with reliable
# Tamil sources and local speakers before treating it as authoritative.
STARTER_WORDS = [
    {
        "spoken_form": "திருப்பரப்பு",
        "canonical_form": "திருப்பரப்பு",
        "category": "place",
        "region": "கன்னியாகுமரி",
        "approved": True,
    },
    {
        "spoken_form": "கன்னியாகுமரி",
        "canonical_form": "கன்னியாகுமரி",
        "category": "place",
        "region": "தமிழ்நாடு",
        "approved": True,
    },
]

def seed_vocabulary(db: Session):
    for item in STARTER_WORDS:
        exists = db.query(Vocabulary).filter(
            Vocabulary.spoken_form == item["spoken_form"],
            Vocabulary.canonical_form == item["canonical_form"],
        ).first()
        if not exists:
            db.add(Vocabulary(**item))
    db.commit()
