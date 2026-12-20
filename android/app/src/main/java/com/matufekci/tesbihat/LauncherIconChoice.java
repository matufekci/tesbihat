package com.matufekci.tesbihat;

/** Allow-list: never construct component names from arbitrary web input. */
public final class LauncherIconChoice {
    public static final String[] NAMES = { "system", "dark", "light", "amoled", "rose", "rose_dark" };
    private LauncherIconChoice() {}

    public static String fromTheme(String theme) {
        if (theme == null) return null;
        switch (theme) {
            case "system": case "dark": case "light": case "amoled": case "rose": return theme;
            case "rose-dark": return "rose_dark";
            default: return null;
        }
    }
}
