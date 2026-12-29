//! Windows Taskbar Jump List: right-click the Adhkār taskbar icon to jump straight into
//! Morning adhkār, Evening adhkār, Qurʾān, or Tracker, localized in English or Arabic.
use windows::core::Interface;
use windows::Win32::Foundation::PROPERTYKEY;
use windows::Win32::System::Com::{CoCreateInstance, CLSCTX_INPROC_SERVER};
use windows::Win32::UI::Shell::Common::{IObjectArray, IObjectCollection};
use windows::Win32::UI::Shell::PropertiesSystem::IPropertyStore;
use windows::Win32::UI::Shell::{
    DestinationList, EnumerableObjectCollection, ICustomDestinationList, IShellLinkW, ShellLink,
};
use windows::Win32::System::Com::StructuredStorage::PROPVARIANT;

use adhkar_common::{self as ac, h};

// PKEY_Title = {F29F85E0-4FF9-1068-AB91-08002B27B3D9}, PID 2
const PKEY_TITLE: PROPERTYKEY = PROPERTYKEY {
    fmtid: windows::core::GUID::from_u128(0xF29F85E0_4FF9_1068_AB91_08002B27B3D9),
    pid: 2,
};

fn make_task(exe: &str, args: &str, title: &str) -> Option<IShellLinkW> {
    unsafe {
        let link: IShellLinkW = CoCreateInstance(&ShellLink, None, CLSCTX_INPROC_SERVER).ok()?;
        link.SetPath(&h(exe)).ok()?;
        link.SetArguments(&h(args)).ok()?;
        link.SetIconLocation(&h(exe), 0).ok()?;
        link.SetDescription(&h(title)).ok()?;
        if let Ok(store) = link.cast::<IPropertyStore>() {
            let val = PROPVARIANT::from(title);
            let _ = store.SetValue(&PKEY_TITLE, &val);
            let _ = store.Commit();
        }
        Some(link)
    }
}

pub fn update(ar: bool) {
    let exe = ac::exe_path();
    if exe.is_empty() {
        return;
    }
    let items: [(&str, &str); 4] = if ar {
        [
            ("--route=c/morning", "أذكار الصباح"),
            ("--route=c/evening", "أذكار المساء"),
            ("--route=quran", "القرآن الكريم"),
            ("--route=tracker", "العدّاد"),
        ]
    } else {
        [
            ("--route=c/morning", "Morning adhkār"),
            ("--route=c/evening", "Evening adhkār"),
            ("--route=quran", "Qurʾān"),
            ("--route=tracker", "Tracker"),
        ]
    };
    unsafe {
        let Ok(list): Result<ICustomDestinationList, _> =
            CoCreateInstance(&DestinationList, None, CLSCTX_INPROC_SERVER)
        else {
            return;
        };
        let mut slots = 0u32;
        if list.BeginList::<IObjectArray>(&mut slots).is_err() {
            return;
        }
        let Ok(col): Result<IObjectCollection, _> =
            CoCreateInstance(&EnumerableObjectCollection, None, CLSCTX_INPROC_SERVER)
        else {
            let _ = list.AbortList();
            return;
        };
        for (arg, title) in items {
            if let Some(link) = make_task(&exe, arg, title) {
                let _ = col.AddObject(&link);
            }
        }
        if let Ok(arr) = col.cast::<IObjectArray>() {
            if list.AddUserTasks(&arr).is_ok() {
                let _ = list.CommitList();
                return;
            }
        }
        let _ = list.AbortList();
    }
}
