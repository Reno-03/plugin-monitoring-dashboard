from pydantic import BaseModel


# Pydantic model for activation request body
class ActivateRequest(BaseModel):
    domain: str
    owner_email: str = None
    plugin_version: str = "1.0"
    wordpress_version: str
    php_version: str
    active_plugins_count: int
    active_theme: str
    theme_version: str
    server_software: str


class HeartbeatSchema(BaseModel):
    website_id: int
    plugin_version: str
    domain: str
    wordpress_version: str
    php_version: str
    active_plugins_count: int
    active_theme: str
    theme_version: str
    server_software: str