from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, TIMESTAMP, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import datetime
from .database import Base


class Website(Base):
    __tablename__ = "websites"

    id = Column(Integer, primary_key=True, index=True)
    domain = Column(String, unique=True, index=True, nullable=False)
    owner_email = Column(String)
    created_at = Column(TIMESTAMP(timezone=True), default=datetime.datetime.now)

    plugin_version = Column(String, default="1.0")
    wordpress_version = Column(String)
    php_version = Column(String)

    active_plugins_count = Column(Integer)
    active_theme = Column(String)
    theme_version = Column(String)
    server_software = Column(String)

    last_seen = Column(TIMESTAMP(timezone=True))

    licenses = relationship("License", back_populates="website")


class APIKey(Base):
    __tablename__ = "api_keys"

    id = Column(Integer, primary_key=True, index=True)
    website_id = Column(Integer, ForeignKey("websites.id"), nullable=False)
    api_key = Column(String, unique=True, index=True, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(TIMESTAMP(timezone=True), default=datetime.datetime.now)


class License(Base):
    __tablename__ = "licenses"

    id = Column(Integer, primary_key=True, index=True)
    website_id = Column(Integer, ForeignKey("websites.id"))
    license_key = Column(String, unique=True, index=True, nullable=False)
    status = Column(String, default="active")
    issued_at = Column(TIMESTAMP(timezone=True), default=datetime.datetime.now)

    website = relationship("Website", back_populates="licenses")


class WebsiteLog(Base):
    __tablename__ = "website_logs"

    id = Column(Integer, primary_key=True, index=True)
    website_id = Column(Integer, ForeignKey("websites.id"))
    event_type = Column(String(50))
    message = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

