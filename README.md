# Plugin Dashboard System

## Overview

This system is designed to **monitor, manage, and license websites** using a custom plugin.  
It consists of four main layers: Client Website + Plugin, Backend API, Database, and Admin Dashboard.


## System Architecture

### 1. Client Website + Plugin (Wordpress)
- Websites install the company’s plugin (WordPress / Shop).
- Plugin responsibilities:
  - Install & activate
  - Send HTTPS requests to the backend with website info (domain, plugin version, license key)


### 2. Backend API (FastAPI)
- Handles core logic:
  - Authentication (API keys)
  - Website registration
  - License validation
  - Storing website data
- Acts as a bridge between the plugin and the database.


### 3. Database (SQLAlchemy + Alembic)
- Stores all system data in structured tables:
  - **Websites Table:** domain, plugin version, status, last seen
  - **API Keys Table:** unique API keys for authentication
  - **License Info Table:** license key, type, expiration, status
- Ensures data persistence and supports queries for the dashboard.


### 4. Admin Dashboard (React)
- Provides a visual interface for the company to:
  - View registered websites
  - Monitor plugin versions and activity
  - Manage licenses
- Retrieves data from the backend API in real-time.


## System Flow
1. Website + Plugin
2. Backend API (FastAPI)
3. Database (Websites, API Keys, License Info)
4. Admin Dashboard (React)


## Key Points
- **API-driven architecture:** Plugins and dashboard communicate with the backend via REST API.
- **Secure:** Each plugin uses a unique API key for authentication.
- **Scalable:** Backend and database can handle multiple websites.
- **Centralized management:** All website and license data is stored and monitored in one place.