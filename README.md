# Tailnet Desktop Share

Open the same Windows DSH desktop host in a phone browser through authenticated Tailscale Serve.

## Installation

Install into the package-based DSH profile that runs your Host. Back up the profile first. These integrations target the DSH API shapes around 0.2.2 RC5. Check matching package and Host versions before enabling a plugin on another release. The plugins are distributed as Git repositories.

1. Clone `https://github.com/dangelo352/dsh-tailnet-share.git` to a local plugin directory. Install its dependencies in that clone before linking it. The Development section lists the package manager for each plugin.
2. In the chosen DSH profile directory, run `pnpm add 'link:/absolute/path/to/dsh-tailnet-share'`.
3. Add `dsh-desktop-share` to the existing `dsh.profile.bundles` list in the profile's `package.json`.
4. Apply any configuration below to the profile patch and reload DSH at an idle boundary.

### Install and configure

Join both devices to the same tailnet and enable HTTPS for Tailscale Serve. Include the package in the desktop profile. Merge [the sample profile patch](profile-integration.patch.yml) with your real tailnet hostname and a file path in your own Windows account's private profile directory. The default bundle patch is inert until the operator adds this component. Grant the desktop Windows account permission to change its node's Serve configuration.

### Connection lifecycle

The plugin runs with DSH's connection service. It resolves the current Host PID's IPv4 loopback listener via `netstat.exe`, maps tailnet HTTPS port 443 to that listener using `tailscale serve`, and writes DSH's authenticated URL to the configured file. This replaces the node's HTTPS Serve target on that port. Use the generated URL in the phone browser while the desktop Host is running. Both surfaces connect to that one Host and use the same sessions.

### Privacy and troubleshooting

The exported URL contains an authentication credential. Use a file inside your Windows user directory with restricted ACLs. The POSIX file mode passed by the plugin does not replace a Windows ACL check. Never commit or paste the generated URL to public channels. Use Tailscale Serve rather than publishing the DSH port to the Internet.

If the page is blank or unreachable, check that the phone is connected to the tailnet, confirm the desktop DSH Host is running, and inspect `tailscale serve status` for the correct loopback target. Check the DSH startup log for a synchronization warning. Turn off the 443 Serve mapping manually if you want to retire this link, after checking that the mapping belongs to DSH.

## Development

```sh
node --check index.js
```

Use a separate DSH test profile when changing Host lifecycle hooks. For rollback, remove this plugin from the profile's bundle list, restore any profile settings you edited, then reload DSH.

## Reporting issues

Include DSH version, platform, reproduction steps and the relevant error or event sequence. Use synthetic sessions and redact account, host, token, and workspace information.
