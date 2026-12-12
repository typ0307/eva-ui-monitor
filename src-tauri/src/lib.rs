use serde::Serialize;
use std::path::Path;
use std::sync::{Mutex, OnceLock};
use sysinfo::{Disks, System};

static SYSTEM: OnceLock<Mutex<System>> = OnceLock::new();

#[derive(Serialize)]
struct SystemStats {
    cpu_usage: f32,
    memory_used: u64,
    memory_total: u64,
    uptime: u64,
    cpu_count: usize,
    disk_total: Option<u64>,
    disk_available: Option<u64>,
}

#[tauri::command]
fn get_system_stats() -> Result<SystemStats, String> {
    let system = SYSTEM.get_or_init(|| Mutex::new(System::new_all()));
    let mut system = system.lock().map_err(|error| error.to_string())?;
    system.refresh_cpu_all();
    system.refresh_memory();
    let disks = Disks::new_with_refreshed_list();
    let root_disk = disks
        .iter()
        .find(|disk| disk.mount_point() == Path::new("/System/Volumes/Data"))
        .or_else(|| {
            disks
                .iter()
                .find(|disk| disk.mount_point() == Path::new("/"))
        });

    Ok(SystemStats {
        cpu_usage: system.global_cpu_usage(),
        memory_used: system.used_memory(),
        memory_total: system.total_memory(),
        uptime: System::uptime(),
        cpu_count: system.cpus().len(),
        disk_total: root_disk.map(|disk| disk.total_space()),
        disk_available: root_disk.map(|disk| disk.available_space()),
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![get_system_stats])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
