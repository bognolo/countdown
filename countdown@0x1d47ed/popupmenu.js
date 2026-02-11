import GLib from 'gi://GLib';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';

import * as main from 'resource:///org/gnome/shell/ui/main.js';
import * as panelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';

import { getDateFromString, getDateString, getTimeString } from './utils.js';

function getTimer(targetDate, onComplete, notifyBefore = - 1) {
    let notified = false;
    return () => {
        let res = Math.floor((targetDate - new Date()) / 1000);
        if (!notified && res <= notifyBefore) {
            main.notify("Countdown");
            notified = true;
        }
        else if (res <= 0)
            onComplete();
        return res;
    }
}

var CountdownButton = GObject.registerClass(
    {},
    class CountdownButton extends panelMenu.Button {
        _init(settings) {
            super._init(0.0, "Countdown", false);

            this.settings = settings;

            this.refreshTimeout = null;

            this.box = new St.BoxLayout();
            this.add_child(this.box);

            this.label = new St.Label({
                text: _("Intializing..."),
                y_align: Clutter.ActorAlign.CENTER
            });

            this.box.add_child(this.label);

            const EXTENSION_INDEX = this.settings.get_int('extension-index');
            const EXTENSION_PLACE = this.settings.get_string('extension-place');
            main.panel.addToStatusArea('Countdown', this, EXTENSION_INDEX, EXTENSION_PLACE);

            this.updatePadding();
            this.updateTrayPosition();


            this.settings.connect('changed::left-padding', this.updatePadding.bind(this));
            this.settings.connect('changed::right-padding', this.updatePadding.bind(this));
            this.settings.connect('changed::extension-index', this.updateTrayPosition.bind(this));
            this.settings.connect('changed::extension-place', this.updateTrayPosition.bind(this));


            this.setTimerText();
            this.start();
        }


        updatePadding() {
            let LEFT_PADDING = this.settings.get_int('left-padding');
            let RIGHT_PADDING = this.settings.get_int('right-padding');
            this.box.set_style("padding-left: " + LEFT_PADDING + "px;"
                + "padding-right: " + RIGHT_PADDING + "px; ");
        }

        updateTrayPosition() {
            const EXTENSION_PLACE = this.settings.get_string('extension-place');
            const EXTENSION_INDEX = this.settings.get_int('extension-index');

            if (this.container.get_parent())
                this.container.get_parent().remove_child(this.container);

            if (EXTENSION_PLACE == "left") {
                main.panel._leftBox.insert_child_at_index(this.container, EXTENSION_INDEX);
            }
            else if (EXTENSION_PLACE == "center") {
                main.panel._centerBox.insert_child_at_index(this.container, EXTENSION_INDEX);
            }
            else if (EXTENSION_PLACE == "right") {
                main.panel._rightBox.insert_child_at_index(this.container, EXTENSION_INDEX);
            }
        }

        setTimerText() {
            let timeDiff = Math.floor(Math.abs((getDateFromString(this.settings.get_int('target-day'), this.settings.get_int('target-month'), this.settings.get_int('target-year')) -new Date() ))/1000);
            let prefix=this.settings.get_string('prefix')
            let timerText="";

            let ss = timeDiff % 60;
            let mm = Math.floor((timeDiff % 3600) / 60);
            let hh = Math.floor((timeDiff % 86400) / 3600);
            let dd = Math.floor(timeDiff / 86400) % 7;
            let ww = Math.floor(timeDiff / 86400 / 7);

            if (this.settings.get_boolean("show-seconds"))
                timerText = `${prefix} ${ww}w ${dd}d  ${hh}h  ${mm}m  ${ss}s`;
            else
                timerText = `${prefix} ${ww}w ${dd}d  ${hh}h  ${mm}m`;

            this.label.set_text(timerText);

        }

        start() {
            this.stop();
            this.refreshTimeout = GLib.timeout_add_seconds(
                GLib.PRIORITY_DEFAULT,
                1,
                () => {
                    this.setTimerText();
                    return true;
                }
            );
        }

        stop() {
            if (this.refreshTimeout)
                GLib.source_remove(this.refreshTimeout);
            this.refreshTimeout = null;
        }

        destroy() {
            this.stop();
            this.settings = null;
            this.menu.removeAll();
            super.destroy();
        }
    }
);

export { CountdownButton };
