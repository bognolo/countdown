import Gio from 'gi://Gio';
import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';

import { ExtensionPreferences, gettext as _ } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class CountdownPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        let settings = this.getSettings();

        //panel page:
        let page = addPreferencesPage(window, 'Panel', 'computer-symbolic');

        let group = addGroup(page, 'Position');
        addDropDown(settings, group, 'extension-place', 'Extension place', { 'left': 'left', 'center': 'center', 'right': 'right' }, undefined);
        addSpinButton(settings, group, 'extension-index', 'Extension index', 0, 20, "Set widget location within with respect to other adjacent widgets");
        addSpinButton(settings, group, 'left-padding', 'Left padding', 0, 500, undefined);
        addSpinButton(settings, group, 'right-padding', 'Right padding', 0, 500, undefined);

        group = addGroup(page, 'Display');
        addSpinButton(settings,group,'target-day','Target Day',1,31, undefined);
        addSpinButton(settings,group,'target-month','Target Month',1,12, undefined);
        let currentYear=new Date().getFullYear();
        addSpinButton(settings,group,'target-year','Target Year',currentYear,currentYear + 2, undefined);
        addEntry(settings,group,'prefix','Prefix',undefined);
        addSwitch(settings, group, 'show-seconds', 'Show seconds in panel');
    }
}

function addPreferencesPage(window, name, icon) {
    let thisPage = new Adw.PreferencesPage({
        name: name,
        title: name,
        icon_name: icon,
    });
    window.add(thisPage);
    return thisPage;
}

function addGroup(page, title) {
    let thisGroup = new Adw.PreferencesGroup({ title: title });
    page.add(thisGroup);
    return thisGroup;
}

// Adwaita 'Row' functions, they add a row to the target group with the widget(s) specified

function addSpinButton(settings, group, setting, labelstring, lower, upper, labeltooltip) {
    let row = buildActionRow(labelstring, labeltooltip);

    let thisResetButton = buildResetButton(settings, setting);

    let thisSpinButton = new Gtk.SpinButton({
        adjustment: new Gtk.Adjustment({
            lower: lower,
            upper: upper,
            step_increment: 1
        }),
        valign: Gtk.Align.CENTER,
        halign: Gtk.Align.END,
        visible: true
    });
    settings.bind(setting, thisSpinButton, 'value', Gio.SettingsBindFlags.DEFAULT);

    row.add_suffix(thisResetButton);
    row.add_suffix(thisSpinButton);

    thisSpinButton.connect('changed', () => {
        if (thisSpinButton.text == settings.get_default_value(setting).print(true))
            thisResetButton.set_visible(false)
        else
            thisResetButton.set_visible(true)
    })

    group.add(row);
    return row;
}

function addDropDownsList(settings, group, settingsList, labelstring, optionsList, labeltooltip, width) {
    let row = buildActionRow(labelstring, labeltooltip);

    let thisDropDownList = [];//keep list of all dropDowns created (required for reset button generation/visibility)
    for (let i = 0; i < settingsList.length; i++)//generate dropdown for each setting
        thisDropDownList.push(buildDropDown(settings, settingsList[i], optionsList[i], width));

    //generate reset button (single button for all drop downs)
    let thisResetButton = buildDropDownResetButton(settings, settingsList, thisDropDownList, optionsList);
    row.add_suffix(thisResetButton);

    for (let i = 0; i < thisDropDownList.length; i++) {
        thisDropDownList[i].connect('notify::selected-item', () => {
            settings.set_string(settingsList[i], Object.values(optionsList[i])[thisDropDownList[i].get_selected()]);
            //set reset button visibility to true if any of the settings is different from default
            let setVisible = setDropDownResetVisibility(settings, settingsList, thisDropDownList, optionsList);
            thisResetButton.set_visible(setVisible);
        });
        row.add_suffix(thisDropDownList[i]);
    }

    group.add(row);
    return thisDropDownList;
}

function addDropDown(settings, group, setting, labelstring, options, labeltooltip, width = 105) {
    return addDropDownsList(settings, group, [setting], labelstring, [options], labeltooltip, width);
}

function addSwitch(settings, group, setting, labelstring, labeltooltip) {
    let row = buildActionRow(labelstring, labeltooltip);

    let thisResetButton = buildResetButton(settings, setting);
    row.add_suffix(thisResetButton);

    let thisSwitch = new Gtk.Switch({
        valign: Gtk.Align.CENTER,
        halign: Gtk.Align.END,
        visible: true
    });
    settings.bind(setting, thisSwitch, 'active', Gio.SettingsBindFlags.DEFAULT);
    row.add_suffix(thisSwitch);

    thisSwitch.connect('notify::active', () => {
        if (thisSwitch.state == (settings.get_default_value(setting).print(true) === "true"))
            thisResetButton.set_visible(false);
        else
            thisResetButton.set_visible(true)
    })

    group.add(row)
}

function addEntry(settings, group, setting, labelstring, labeltooltip) {
    let row = buildActionRow(labelstring, labeltooltip);

    let thisResetButton = buildResetButton(settings, setting);
    row.add_suffix(thisResetButton);

    let thisEntry = new Gtk.Entry({
        valign: Gtk.Align.CENTER,
        halign: Gtk.Align.END,
        width_request: 200,
        visible: true
    });
    settings.bind(setting, thisEntry, 'text', Gio.SettingsBindFlags.DEFAULT);
    row.add_suffix(thisEntry);

    thisEntry.connect('changed', () => {
        if (thisEntry.text == settings.get_default_value(setting).print(true).replaceAll('\'', ''))
            thisResetButton.set_visible(false);
        else
            thisResetButton.set_visible(true)
    })

    group.add(row)
}

function addButton(group, labelstring, callback) {
    let thisButton = buildButton(labelstring, callback);
    group.add(thisButton);
    return thisButton;
}

// 'build' functions, they build "generic" widgets of the specified type and returns it

function buildActionRow(labelstring, labeltooltip) {
    let row = new Adw.ActionRow({ title: labelstring });
    if (labeltooltip) {
        if (labeltooltip.length > 70) { //could make every tooltip a button if preferred
            let thisInfoButton = buildInfoButton(labeltooltip);
            row.add_suffix(thisInfoButton);
        }
        else
            row.subtitle = labeltooltip;
    }

    return row;
}

function buildInfoButton(labeltooltip) {
    let thisInfoButton = new Gtk.MenuButton({
        valign: Gtk.Align.CENTER,
        icon_name: 'info-symbolic',
        visible: true
    });
    thisInfoButton.add_css_class('flat');
    // thisInfoButton.add_css_class('circular');
    let thisPopover = new Gtk.Popover();
    let thisLabel = new Gtk.Label({
        label: labeltooltip
    });
    thisPopover.set_child(thisLabel);
    thisInfoButton.set_popover(thisPopover);

    return thisInfoButton;
}

function buildResetButton(settings, setting) {
    let thisResetButton = new Gtk.Button({
        valign: Gtk.Align.CENTER,
        icon_name: 'edit-clear-symbolic-rtl',
        visible: false
    });

    //hide if matches default setting
    if (settings.get_value(setting).print(true) != settings.get_default_value(setting).print(true))
        thisResetButton.set_visible(true);

    thisResetButton.add_css_class('flat');
    thisResetButton.set_tooltip_text('Reset to Default');

    thisResetButton.connect('clicked', () => { settings.reset(setting) });

    return thisResetButton;
}

function buildDropDown(settings, setting, options, width) {
    let thisDropDown = new Gtk.DropDown({
        model: Gtk.StringList.new(Object.keys(options)),
        selected: Object.values(options).indexOf(settings.get_string(setting)),
        valign: Gtk.Align.CENTER,
        halign: Gtk.Align.END
    });

    thisDropDown._defaultValueIndex = Object.values(options).indexOf(settings.get_default_value(setting).get_string()[0]);

    if (width)
        thisDropDown.set_size_request(width, -1);

    return thisDropDown;
}

function buildDropDownResetButton(settings, setting, dropDown, options) {
    let thisResetButton = new Gtk.Button({
        valign: Gtk.Align.CENTER,
        icon_name: 'edit-clear-symbolic-rtl',
        visible: false
    });

    //hide if default setting
    setting.forEach((item) => {
        if (settings.get_value(item).print(true) != settings.get_default_value(item).print(true))
            thisResetButton.set_visible(true);
    })

    thisResetButton.add_css_class('flat');
    thisResetButton.set_tooltip_text('Reset to Default');

    thisResetButton.connect('clicked', () => {
        for (let i = 0; i < setting.length; i++) {
            settings.reset(setting[i]);
            dropDown[i].set_selected(Object.values(options[i]).indexOf(settings.get_string(setting[i])));
        }
    });

    return thisResetButton;
}

function buildButton(labelstring, callback) {
    let button = new Gtk.Button({
        label: labelstring,
        margin_top: 30,
        visible: true
    });
    button.connect('clicked', callback);

    return button;
}

// helper functions

function setDropDownResetVisibility(settings, settingsList, thisDropDownList, optionsList) { //show reset button if any of the values is different from default
    let setVisible = false;
    for (let i = 0; i < thisDropDownList.length; i++) {
        let thisDropDownValue = Object.values(optionsList[i])[thisDropDownList[i].get_selected()];
        if (thisDropDownValue != settings.get_default_value(settingsList[i]).print(true).replaceAll('\'', ''))
            setVisible = true;
    }
    return setVisible;
}
