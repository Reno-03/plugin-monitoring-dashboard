from fastapi import APIRouter, FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from . import models, crud, database, schemas, dependencies
import secrets
import datetime


# Create tables
models.Base.metadata.create_all(bind=database.engine)

# Initialize FastAPI app and router
app = FastAPI(title="Plugin Dashboard API")
router = APIRouter()

# CORS middleware for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# NOTE: CURRENT PHP ACTIVATE CODE:
"""
$body = json_encode([
        "domain" => $domain,
        "owner_email" => $owner_email,
        "plugin_version" => $plugin_version
    ]);

$response = wp_remote_post(KAPWA_API_BASE . '/activate', [
        'headers' => ['Content-Type' => 'application/json'],
        'body' => $body
    ]);
"""


# API endpoint to activate website and generate API key
@app.post("/activate")
def activate_website(request: schemas.ActivateRequest, db: Session = Depends(dependencies.get_db)):
    # from the request data, retrueve the domain, owner_email, plugin_version
    domain = request.domain
    owner_email = request.owner_email
    plugin_version = request.plugin_version
    wordpress_version = request.wordpress_version
    php_version = request.php_version
    active_plugins_count = request.active_plugins_count
    active_theme = request.active_theme
    theme_version = request.theme_version
    server_software = request.server_software
    print(request)

    # check if the website already exists, if not create it
    website = db.query(models.Website).filter(models.Website.domain == domain).first()
    if not website:
        website = crud.create_website(db, domain, owner_email, plugin_version, active_plugins_count, active_theme, theme_version, server_software, wordpress_version, php_version)
    else:
        website.plugin_version = plugin_version
        website.wordpress_version = wordpress_version
        website.php_version = php_version
        website.active_plugins_count = active_plugins_count
        website.active_theme = active_theme
        website.theme_version = theme_version
        website.server_software = server_software
        website.last_seen = datetime.datetime.now()
        db.commit()
    # Create API Key (if not exists)
    api_key = db.query(models.APIKey).filter(models.APIKey.website_id == website.id).first()
    if not api_key:
        api_key = crud.create_api_key(db, website.id)

    # # Update website with WordPress and PHP versions
    # website.wordpress_version = wordpress_version
    # website.php_version = php_version
    # db.commit()

    # Create License (if not exists)
    license = db.query(models.License).filter(models.License.website_id == website.id).first()
    if not license:
        license = crud.create_license(db, website.id, status="active", expiry=None)

    crud.create_log(
        db,
        website_id=website.id,
        event_type="activation",
        message=f"Website activated with domain {website.domain}, plugin {website.plugin_version}, PHP {website.php_version}, WordPress {website.wordpress_version}"
    )

    # return the website ID, API key, and license key
    return {
        "website_id": website.id,
        "api_key": api_key.api_key,
        "license_key": license.license_key,
        "plugin_version": website.plugin_version,
        "wordpress_version": website.wordpress_version,
        "php_version": website.php_version,
        "domain": website.domain,
        "owner_email": website.owner_email,
        "active_plugins_count": website.active_plugins_count,
        "active_theme": website.active_theme,
        "theme_version": website.theme_version,
        "server_software": website.server_software,
        "last_seen": website.last_seen.isoformat() if website.last_seen else None
    }


# NOTE: CURRENT PHP SEND HEARTBEAT CODE:
"""
$body = json_encode([
        'website_id' => $website_id,
        'plugin_version' => '1.0',
        'domain' => get_site_url()
    ]);

$response = wp_remote_post(KAPWA_API_BASE . '/heartbeat', [
    'headers' => [
        'Content-Type' => 'application/json',
        'Authorization' => 'Bearer ' . $api_key
    ],
    'body' => $body
]);
"""

@router.post("/heartbeat")
def heartbeat(
    data: schemas.HeartbeatSchema,
    website: models.Website = Depends(dependencies.get_current_website), # get website from API key, also validates API key using Security dependency
    db: Session = Depends(dependencies.get_db)
):
    
    # Validate that the website_id in the JSON matches the API key
    if data.website_id != website.id:
        raise HTTPException(status_code=403, detail="Website ID does not match API key")
    
    # Update last_seen and optionally return license info.
    website.last_seen = datetime.datetime.now()

    website.plugin_version = data.plugin_version
    website.wordpress_version = data.wordpress_version
    website.php_version = data.php_version

    website.active_plugins_count = data.active_plugins_count
    website.active_theme = data.active_theme
    website.theme_version = data.theme_version
    website.server_software = data.server_software
    db.commit()

    crud.create_log(
        db, 
        website_id=website.id, 
        event_type="heartbeat",
        message=f"Heartbeat received: plugin {data.plugin_version}, PHP {data.php_version}, WordPress {data.wordpress_version}"
    )
    
    # Optionally return license info
    license = db.query(models.License).filter(models.License.website_id == website.id).first()

    return {
        "message": "Heartbeat updated",
        "plugin_version": data.plugin_version,
        "wordpress_version": data.wordpress_version,
        "php_version": data.php_version,
        "license_key": license.license_key if license else None,
        "license_status": license.status if license else None,
        "active_plugins_count": data.active_plugins_count,
        "active_theme": data.active_theme,
        "theme_version": data.theme_version,
        "server_software": data.server_software
    }


# API endpoint to list all activated websites (for testing) - for React dashboard
@router.get("/websites")
def get_websites(db: Session = Depends(dependencies.get_db)):
    websites = db.query(models.Website).all()
    result = []
    
    for site in websites:
        # Get API key (assume only one per website)
        api_key_obj = db.query(models.APIKey).filter(models.APIKey.website_id == site.id).first()
        api_key = api_key_obj.api_key if api_key_obj else None

        # Get License key (assume only one per website)
        license_obj = db.query(models.License).filter(models.License.website_id == site.id).first()
        license_key = license_obj.license_key if license_obj else None

        result.append({
            "id": site.id,
            "domain": site.domain,
            "owner_email": site.owner_email,
            "plugin_version": site.plugin_version,
            "api_key": api_key,
            "wordpress_version": site.wordpress_version,
            "php_version": site.php_version,
            "license_key": license_key,
            "license_status": license_obj.status if license_obj else None,
            "created_at": site.created_at.isoformat() if site.created_at else None,
            "active_plugins_count": site.active_plugins_count,
            "active_theme": site.active_theme,
            "theme_version": site.theme_version,
            "server_software": site.server_software,
            "last_seen": site.last_seen.isoformat() if site.last_seen else None
        })

    return result
    

# API endpoint to create a license for a website (for testing)
@router.post("/licenses")
def create_license(website_id: int, db: Session = Depends(dependencies.get_db)):
    website = db.query(models.Website).filter(models.Website.id == website_id).first()
    if not website:
        raise HTTPException(status_code=404, detail="Website not found")

    license_key = secrets.token_hex(16)
    license = models.License(website_id=website.id, license_key=license_key)
    db.add(license)
    db.commit()
    db.refresh(license)
    return {"license_key": license.license_key, "status": license.status}

@router.put("/licenses/{website_id}/status")
def update_license_status(website_id: int, payload: dict, db: Session = Depends(dependencies.get_db)):
    license = db.query(models.License).filter(models.License.website_id == website_id).first()
    if not license:
        raise HTTPException(status_code=404, detail="License not found")
    
    license.status = payload.get("status", license.status)
    db.commit()

    crud.create_log(
        db, 
        website_id=website_id, 
        event_type="license_change",
        message=f"License status changed to {payload.get('status')}"
    )
        
    db.refresh(license)
    return {"license_key": license.license_key, "status": license.status}


@router.get("/websites/{website_id}/logs")
def get_website_logs(website_id: int, db: Session = Depends(dependencies.get_db)):
    logs = db.query(models.WebsiteLog).filter(models.WebsiteLog.website_id == website_id).order_by(models.WebsiteLog.created_at.desc()).all()
    return [{"event_type": l.event_type, "message": l.message, "created_at": l.created_at.isoformat()} for l in logs]


app.include_router(router) 
