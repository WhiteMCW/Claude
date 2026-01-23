/**
 * Header Component
 *
 * App header with user info and navigation.
 */

import React from 'react';
import {
  Button,
  Menu,
  MenuTrigger,
  MenuList,
  MenuItem,
  MenuPopover,
  Avatar,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import {
  Settings24Regular,
  SignOut24Regular,
  ChevronLeft24Regular,
  MoreHorizontal24Regular,
} from '@fluentui/react-icons';

import type { User } from '../../types';

const useStyles = makeStyles({
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  left: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  title: {
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase400,
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    cursor: 'pointer',
    padding: tokens.spacingHorizontalXS,
    borderRadius: tokens.borderRadiusMedium,
    ':hover': {
      backgroundColor: tokens.colorNeutralBackground1Hover,
    },
  },
  userName: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
    maxWidth: '120px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
});

interface HeaderProps {
  user: User | null;
  onLogout: () => void;
  onOpenSettings: () => void;
  showBackButton?: boolean;
  onBack?: () => void;
  title?: string;
}

const Header: React.FC<HeaderProps> = ({
  user,
  onLogout,
  onOpenSettings,
  showBackButton,
  onBack,
  title = 'BLTN',
}) => {
  const styles = useStyles();

  return (
    <div className={styles.header}>
      <div className={styles.left}>
        {showBackButton && onBack && (
          <Button
            appearance="subtle"
            icon={<ChevronLeft24Regular />}
            onClick={onBack}
            aria-label="Go back"
          />
        )}
        <span className={styles.title}>{title}</span>
      </div>

      <div className={styles.right}>
        {user && (
          <Menu>
            <MenuTrigger disableButtonEnhancement>
              <div className={styles.userInfo}>
                <Avatar
                  name={user.name}
                  size={28}
                  color="brand"
                />
                <span className={styles.userName}>{user.name}</span>
                <MoreHorizontal24Regular />
              </div>
            </MenuTrigger>

            <MenuPopover>
              <MenuList>
                <MenuItem
                  icon={<Settings24Regular />}
                  onClick={onOpenSettings}
                >
                  Settings
                </MenuItem>
                <MenuItem
                  icon={<SignOut24Regular />}
                  onClick={onLogout}
                >
                  Sign Out
                </MenuItem>
              </MenuList>
            </MenuPopover>
          </Menu>
        )}
      </div>
    </div>
  );
};

export default Header;
