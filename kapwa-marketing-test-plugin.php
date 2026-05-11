<?php
/**
 * Plugin Name: Kapwa Marketing Test Plugin
 * Description: Simulate client activation, register website to backend, and schedule heartbeat/license check.
 * Version: 1.0
 * Author: Your Company
 */

if (!defined('ABSPATH')) {
    exit; // Exit if accessed directly
}

// Backend API URL
define('KAPWA_API_BASE', 'http://127.0.0.1:8000'); // Change if deployed

// ----------------------------
// 1. Activation Hook
// ----------------------------
register_activation_hook(__FILE__, 'kapwa_activate_plugin');

// function kapwa_activate_plugin() {
//     global $wp_version;

//     $domain = get_site_url();
//     $owner_email = get_option('admin_email');
//     $plugin_version = '1.0';
//     $wordpress_version = $wp_version;
//     $php_version = phpversion();

//     // New Data
//     $count_active_plugins = count((array) get_option('active_plugins', []));
//     $theme = wp_get_theme();
//     $active_theme = $theme->get('Name');
//     $theme_version = $theme->get('Version');
//     $server_software = $_SERVER['SERVER_SOFTWARE'] ?? 'unknown';

//      $body = json_encode([
//         "domain" => $domain,
//         "owner_email" => $owner_email,
//         "plugin_version" => $plugin_version,
//         "wordpress_version" => $wordpress_version,
//         "php_version" => $php_version,
//         "active_plugins_count" => $count_active_plugins,
//         "active_theme" => $active_theme,
//         "theme_version" => $theme_version,
//         "server_software" => $server_software
//     ]);

//     $response = wp_remote_post(KAPWA_API_BASE . '/activate', [
//         'headers' => ['Content-Type' => 'application/json'],
//         'body' => $body
//     ]);

//        // schedule recurring heartbeat
//     if (!wp_next_scheduled('kapwa_heartbeat_event')) {
//         wp_schedule_event(time(), 'hourly', 'kapwa_heartbeat_event');
//     }
// }

function kapwa_activate_plugin() {
    global $wp_version;

    $domain = get_site_url();
    $owner_email = get_option('admin_email');
    $plugin_version = '1.0';
    $wordpress_version = $wp_version;
    $php_version = phpversion();

    // New Data
    $count_active_plugins = count((array) get_option('active_plugins', []));
    $theme = wp_get_theme();
    $active_theme = $theme->get('Name');
    $theme_version = $theme->get('Version');
    $server_software = $_SERVER['SERVER_SOFTWARE'] ?? 'unknown';

    $body = json_encode([
        "domain" => $domain,
        "owner_email" => $owner_email,
        "plugin_version" => $plugin_version,
        "wordpress_version" => $wordpress_version,
        "php_version" => $php_version,
        "active_plugins_count" => $count_active_plugins,
        "active_theme" => $active_theme,
        "theme_version" => $theme_version,
        "server_software" => $server_software
    ]);

    // ⚡ CALL BACKEND
    $response = wp_remote_post(KAPWA_API_BASE . '/activate', [
        'headers' => ['Content-Type' => 'application/json'],
        'body' => $body
    ]);

    // ✅ STORE API KEY AND WEBSITE INFO
    if (!is_wp_error($response) && wp_remote_retrieve_response_code($response) === 200) {
        $data = json_decode(wp_remote_retrieve_body($response), true);

        if (isset($data['website_id'])) {
            update_option('kapwa_website_id', $data['website_id']);
        }

        if (isset($data['api_key'])) {
            update_option('kapwa_api_key', $data['api_key']);
        }

        if (isset($data['license_key'])) {
            update_option('kapwa_license_key', $data['license_key']);
        }
    }

    // ⚡ SCHEDULE HEARTBEAT
    if (!wp_next_scheduled('kapwa_heartbeat_event')) {
        wp_schedule_event(time(), 'hourly', 'kapwa_heartbeat_event');
    }
}

// ----------------------------
// 2. Deactivation Hook
// ----------------------------
register_deactivation_hook(__FILE__, 'kapwa_deactivate_plugin');

function kapwa_deactivate_plugin() {
    // Remove heartbeat schedule
    $timestamp = wp_next_scheduled('kapwa_heartbeat_event');
    if ($timestamp) wp_unschedule_event($timestamp, 'kapwa_heartbeat_event');
}

// ----------------------------
// 3. Heartbeat / License Check
// ----------------------------
add_action('kapwa_heartbeat_event', 'kapwa_send_heartbeat');

function kapwa_send_heartbeat() {
    global $wp_version;

    $website_id = get_option('kapwa_website_id');
    $api_key = get_option('kapwa_api_key');

    if (!$website_id || !$api_key) return;

    $plugin_version = '1.0';
    $wordpress_version = $wp_version;
    $php_version = phpversion();

    // New Data
    $count_active_plugins = count((array) get_option('active_plugins', []));
    $theme = wp_get_theme();
    $active_theme = $theme->get('Name');
    $theme_version = $theme->get('Version');
    $server_software = $_SERVER['SERVER_SOFTWARE'] ?? 'unknown';

    $body = json_encode([
        'website_id' => $website_id,
        'plugin_version' => $plugin_version,
        'domain' => get_site_url(),
        'wordpress_version' => $wordpress_version,
        'php_version' => $php_version,
        'active_plugins_count' => $count_active_plugins,
        'active_theme' => $active_theme,
        'theme_version' => $theme_version,
        'server_software' => $server_software
    ]);

    $response = wp_remote_post(KAPWA_API_BASE . '/heartbeat', [
        'headers' => [
            'Content-Type' => 'application/json',
            'Authorization' => 'Bearer ' . $api_key
        ],
        'body' => $body
    ]);

    if (is_wp_error($response)) {
        error_log('Heartbeat failed: ' . $response->get_error_message());
        return;
    }

    $code = wp_remote_retrieve_response_code($response);

    if ($code !== 200) {
        error_log('Heartbeat HTTP error: ' . $code);
        return;
    }

    $data = json_decode(wp_remote_retrieve_body($response), true);

    if (isset($data['license_status'])) {
        update_option('kapwa_license_status', $data['license_status']);
    }

    if (isset($data['message'])) {
        update_option('kapwa_license_message', $data['message']);
    }
}

// ----------------------------
// 4. Admin Notice for License Status (optional)
// ----------------------------
add_action('admin_notices', 'kapwa_license_admin_notice');

function kapwa_license_admin_notice() {
    $status = get_option('kapwa_license_status');

    if ($status && $status !== 'active') {
        echo '<div class="notice notice-warning"><p>';
        echo 'Your Kapwa Marketing plugin license is not active. Please check your backend license.';
        echo '</p></div>';
    }
}
