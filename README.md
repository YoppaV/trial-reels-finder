# Trial Reels Finder

See the trial reels of any public Instagram account, from its own profile.

[Download](https://github.com/YoppaV/trial-reels-finder/releases/latest/download/trial-reels-finder.zip) · [How it works](#how-it-works) · [Español](README.es.md)

![Opening the Trials tab on a profile, browsing the grid and playing a trial](docs/demo.webp)

Creators use trial reels to test ideas with people who don't follow them, and those reels stay off their profile. This Chrome extension adds a **Trials** tab that shows them.

## Install

1. [Download the ZIP](https://github.com/YoppaV/trial-reels-finder/releases/latest/download/trial-reels-finder.zip) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder.

Then open a public profile and click the flask, next to Posts and Reels.

## What you can do

- **See current and past trials.** Scroll down to load older ones.
- **Spot what works.** Each trial shows how many times the account's median trial views it got. `2x` or more is highlighted.
- **Watch without leaving the profile**, with sound, caption and public comments.
- **Check the numbers:** views, likes, comments, engagement and length.
- **Move with the keyboard:** arrow keys for the next trial, `Esc` to close.

It works with or without an Instagram session, in light and dark mode, in English and Spanish.

## Questions

**Is it free?** Yes. No sign-up, no paid plan.

**Does it use my account?** The extension's own requests carry no cookies, so they are not tied to your account. They do come from your internet connection. If you are logged in, it also opens the profile's Reels tab, which Instagram loads with your session as usual.

**Does it collect anything?** No. There is no server. Results stay in memory for up to 30 minutes and are gone when you reload or close the page.

**Can the creator tell I looked?** The extension does not follow, like, comment or message anyone.

**Why is a trial missing?** If the creator later shared it with everyone, it is an ordinary reel now. Private accounts and deleted reels are not available either.

**Why is there a reel that isn't a trial?** Reels published only to the Reels tab look the same from outside, so one can slip in now and then.

**It says Instagram answered with an error.** Too many requests in a short time. Wait a while and press **Try again**.

## How it works

Instagram gives visitors without an account two lists of the same profile. The Reels list includes the trials, without marking them. The Posts list leaves them out. The extension compares both and shows the difference.

## Contributing

Bugs and ideas are welcome in [Issues](https://github.com/YoppaV/trial-reels-finder/issues). Instagram changes often, so if the extension stops working, [CONTRIBUTING.md](CONTRIBUTING.md) explains how to fix it.

## Disclaimer

Not affiliated with Instagram or Meta. Automated access may go against Instagram's terms; use it at your own risk.

[MIT license](LICENSE)
