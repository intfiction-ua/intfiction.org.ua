import React from 'react';
import {
  PiGlobe, PiWindowsLogo, PiAppleLogo, PiLinuxLogo, PiAndroidLogo,
  PiAppStoreLogo, PiDeviceTablet, PiBookOpen, PiQuestion,
} from 'react-icons/pi';
import { platformLabel } from '../utils/games';

// one icon per key of PLATFORMS in src/utils/games-keys.js
const ICONS = {
  web: PiGlobe,
  windows: PiWindowsLogo,
  macos: PiAppleLogo,
  linux: PiLinuxLogo,
  android: PiAndroidLogo,
  ios: PiAppStoreLogo,
  ebook: PiDeviceTablet,
  paper: PiBookOpen,
};

const PlatformIcon = ({ platform }) => {
  const Icon = ICONS[platform] || PiQuestion;
  const label = platformLabel(platform);
  return (
    <span className="icon is-small" title={label} role="img" aria-label={label}>
      <Icon aria-hidden="true" />
    </span>
  );
};

export default PlatformIcon;
