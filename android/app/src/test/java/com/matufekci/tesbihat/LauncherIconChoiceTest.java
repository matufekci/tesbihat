package com.matufekci.tesbihat;

import org.junit.Test;
import static org.junit.Assert.*;

public class LauncherIconChoiceTest {
    @Test public void acceptsOnlySupportedThemes() {
        assertEquals("system", LauncherIconChoice.fromTheme("system"));
        assertEquals("dark", LauncherIconChoice.fromTheme("dark"));
        assertEquals("light", LauncherIconChoice.fromTheme("light"));
        assertEquals("amoled", LauncherIconChoice.fromTheme("amoled"));
        assertEquals("rose", LauncherIconChoice.fromTheme("rose"));
        assertEquals("rose_dark", LauncherIconChoice.fromTheme("rose-dark"));
        assertNull(LauncherIconChoice.fromTheme(null));
        assertNull(LauncherIconChoice.fromTheme("../MainActivity"));
    }
}
