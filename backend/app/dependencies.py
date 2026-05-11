from fastapi import Depends, HTTPException, Header, dependencies
from fastapi.params import Security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from app import database, models

# Dependency to get DB session
def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Dependency to get current website based on API key
  
security = HTTPBearer()  # handles Authorization: Bearer <token>

def get_current_website(
    credentials: HTTPAuthorizationCredentials = Security(security),
    db: Session = Depends(get_db)
):
    api_key = credentials.credentials
    website_api = db.query(models.APIKey).filter(models.APIKey.api_key == api_key).first()
    if not website_api or not website_api.is_active:
        raise HTTPException(status_code=401, detail="Invalid API key")
    website = db.query(models.Website).filter(models.Website.id == website_api.website_id).first()
    if not website:
        raise HTTPException(status_code=404, detail="Website not found")
    return website
