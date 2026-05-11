import secrets
from sqlalchemy.orm import Session
from . import models


def create_website(db: Session, domain: str, owner_email: str = None, plugin_version: str = "1.0", active_plugins_count: int = None, active_theme: str = None, theme_version: str = None, server_software: str = None, wordpress_version: str = None, php_version: str = None):
    website = models.Website(
        domain=domain,
        owner_email=owner_email,
        wordpress_version=wordpress_version,
        php_version=php_version,
        plugin_version=plugin_version,
        active_plugins_count=active_plugins_count,
        active_theme=active_theme,
        theme_version=theme_version,
        server_software=server_software
        
    )
    db.add(website)
    db.commit()
    db.refresh(website)
    return website


def create_api_key(db: Session, website_id: int, key: str = None):
    if not key:
        key = secrets.token_hex(16)  # generates 32-character hex key
    api_key = models.APIKey(website_id=website_id, api_key=key)
    db.add(api_key)
    db.commit()
    db.refresh(api_key)
    return api_key


def create_license(db: Session, website_id: int, status: str = "active", expiry=None):
    license_key = secrets.token_hex(16)
    license = models.License(website_id=website_id, license_key=license_key, status=status)
    db.add(license)
    db.commit()
    db.refresh(license)
    return license


def create_log(db: Session, website_id: int, event_type: str, message: str):
    log = models.WebsiteLog(website_id=website_id, event_type=event_type, message=message)
    db.add(log)
    db.commit()
    db.refresh(log)
    return log