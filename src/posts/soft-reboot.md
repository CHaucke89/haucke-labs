---
title: Soft Reboots in openpilot
date: 2026-12-04
description: How the emergence of one convenient openpilot feature broke one of mine, and how I got around it
tags: [openpilot, Linux, Python, Bash]
---

# Building a Soft Reboot for My openpilot Fork (and the Unexpected Headache it Caused)

## Why I wanted a soft reboot

I maintain cloudypilot, my personal fork of sunnypilot/openpilot primarily geared toward HKG angle steering vehicles. When actively developing on the device, a full hardware reboot is a pain for two reasons: it takes a while, and it kills any SSH session you have open. I wanted a way to restart the software quickly without dropping my connection, and a way to quickly restart openpilot while in the car, if needed.

So I built a soft reboot. Restarting the software stack is the easy part: `sudo systemctl restart comma`
The hard part was a side effect I didn't see coming.

## The surprise: a factory reset prompt after a restart

AGNOS, the operating system openpilot runs on, has a built-in system reset feature. If you tap the screen while the device is booting, before the software loads, it shows a system reset prompt. AGNOS decides whether to show it by reading the touchscreen's total touch count.

The problem is that a soft reboot doesn't reset that counter. If you had touched the screen more than four times since the last real boot, the next soft reboot would jump straight into the reset prompt. Cancel was fine, but one accidental tap on OK would wipe the device. That's a bad failure mode for a feature meant to be a convenience.

The check lives in AGNOS's [comma.sh](https://github.com/commaai/agnos-builder/blob/80a7ead0292c317c3df7e8eceb94e87dfafbad05/userspace/root/usr/comma/comma.sh#L59). It reads `/sys/class/input/input2/device/touch_count` and shows the reset prompt when the count is greater than 4.

## Dead end #1: writing to the touch count directly

My first idea was resetting the touch count attribute itself. It's read-only, and no amount of root access changes that. The kernel exposes it as a value you can read but never write.

*/sys/class/input/input2/device/touch\_count*

## Dead end #2: unbind and rebind the touchscreen driver

Next I tried to force the touch count back to zero by unbinding the touchscreen from its driver and rebinding it right away. In theory, the driver reinitializes and the counter starts fresh.

It worked sometimes. Other times the rebind didn't complete properly and the touchscreen was dead until I did a hard reset, which defeats the whole purpose of a soft reboot. I never figured out why it was flaky. My best guess is a timing issue, but I can't say for sure, and I'd rather be upfront about that than invent an explanation.

```python
def soft_reboot(self):
  sudo_write("894000.i2c", "/sys/bus/platform/drivers/i2c_geni/unbind")
  time.sleep(0.5)
  sudo_write("894000.i2c", "/sys/bus/platform/drivers/i2c_geni/bind")
  time.sleep(0.5)    
  os.system("sudo systemctl restart comma")
  ```

## Dead end #3: kill and recreate the tmux session

My next attempt was killing the tmux session entirely, then starting a fresh one:

```python
def soft_reboot(self):
  subprocess.run(["tmux kill-session -t comma"], shell=True)
  subprocess.run(["rm -f /tmp/safe_staging_overlay.lock"], shell=True)
  subprocess.run(["tmux new -s comma -d '/data/continue.sh'"], shell=True)
  ```

The problem with that was the tmux session would not always come back up; running `tmux a` through an active SSH session would come back with `no sessions`, and the device would be stuck on the boot screen.
  
## What worked: a bind mount over the touch count

If I can't change the real file, I can change what the boot logic sees. Every time the software launches, `/etc/mtab` is checked for an existing bind mount of the fake `touch_count`, with its presence indicating a soft reboot has been triggered. If none is found (like after a standard reboot), then it checks for `/data/touch_count`, creating it if not found. Finally, the bind mount. When a soft reboot happens, the reset check reads my fake file, sees zero touches, and moves on.

```bash
TOUCH_COUNT="/sys/class/input/input2/device/touch_count"
FAKE_TOUCH_COUNT="/data/touch_count"

function override_touch_count {
  if ! grep -q "/dev/sda12 $TOUCH_COUNT" /etc/mtab; then
    echo "touch_count entry not found in mtab"
    if [ ! -f "$FAKE_TOUCH_COUNT" ]; then
      echo "Dummy touch_count not found, creating"
      echo -e "0" > "$FAKE_TOUCH_COUNT"
    fi
    echo "Bind mounting dummy touch_count"
    sudo mount --bind -o ro "$FAKE_TOUCH_COUNT" "$TOUCH_COUNT"
  fi
}

override_touch_count
```

And the soft_reboot() function itself is now back to it's original, much simpler form:

```python
  def soft_reboot(self, reason=None):
    subprocess.check_output(["sudo", "systemctl", "restart", "comma"])
```
    
The nice part is how safe this is. A bind mount lives in memory, so a full hardware reboot clears it. After a hard reboot, the real touch count is visible again and the tap-to-reset gesture during boot still works exactly as AGNOS intended. The workaround only applies when I'm soft rebooting and disappears when it shouldn't be there.

## Other approaches I considered

The bind mount wasn't the only option, just the cleanest. Here is what else I weighed. I haven't tested these, so treat them as ideas, not results.

- **Patch the check instead of the counter.** If the boot logic that decides whether to show the reset prompt can be modified, it could compare against a saved baseline and only count touches made since the last soft reboot. The downside is that I'd be changing AGNOS behavior, which is harder to maintain.
- **Power cycle just the touch controller.** If a regulator or reset GPIO is exposed to userspace, toggling it resets the chip properly. That is what unbind and rebind was trying to fake, without the flakiness. It depends on that line being exposed.
- **Reload the driver module.** This only works if the touch driver is built as a module instead of compiled into the kernel.
- **Intercept the read.** Wrapping whatever reads the counter works, but at that point it is the bind mount with extra steps.

The bind mount won because it needs no changes to AGNOS and undoes itself on a real reboot.

## The result

Soft reboots are now much faster than a full reboot, my SSH sessions stay connected, and there's no surprise reset prompt.

## What I learned

- When an attribute is read-only, look for a way to change what reads it instead of fighting it.
- Intermittent failures are worth chasing, but when you can't pin down the cause, routing around them is a fair fix.
- Understanding the layer underneath your code, here AGNOS boot behavior, is what turns a weird bug into a clean fix.
