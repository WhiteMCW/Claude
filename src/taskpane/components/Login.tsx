/**
 * Login Component
 *
 * Displays login screen with SSO options.
 */

import React from 'react';
import {
  Button,
  Title1,
  Body1,
  MessageBar,
  MessageBarBody,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { ShieldCheckmark24Regular } from '@fluentui/react-icons';

const useStyles = makeStyles({
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    padding: tokens.spacingHorizontalXXL,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  logo: {
    width: '80px',
    height: '80px',
    marginBottom: tokens.spacingVerticalL,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.colorBrandBackground,
    borderRadius: tokens.borderRadiusXLarge,
    color: tokens.colorNeutralForegroundOnBrand,
  },
  title: {
    marginBottom: tokens.spacingVerticalS,
    textAlign: 'center',
  },
  subtitle: {
    marginBottom: tokens.spacingVerticalXXL,
    textAlign: 'center',
    color: tokens.colorNeutralForeground2,
  },
  button: {
    width: '100%',
    maxWidth: '280px',
    marginBottom: tokens.spacingVerticalM,
  },
  error: {
    width: '100%',
    maxWidth: '280px',
    marginBottom: tokens.spacingVerticalM,
  },
  footer: {
    marginTop: tokens.spacingVerticalXXL,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
    textAlign: 'center',
  },
});

interface LoginProps {
  onLogin: () => void;
  error?: string | null;
}

const Login: React.FC<LoginProps> = ({ onLogin, error }) => {
  const styles = useStyles();

  return (
    <div className={styles.container}>
      <div className={styles.logo}>
        <ShieldCheckmark24Regular style={{ width: 48, height: 48 }} />
      </div>

      <Title1 className={styles.title}>BLTN</Title1>
      <Body1 className={styles.subtitle}>
        Bulletin Uploader for Law Enforcement
      </Body1>

      {error && (
        <MessageBar intent="error" className={styles.error}>
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      )}

      <Button
        appearance="primary"
        size="large"
        className={styles.button}
        onClick={onLogin}
      >
        Sign in with SSO
      </Button>

      <Body1 className={styles.footer}>
        Sign in with your agency credentials via<br />
        Azure AD, Okta, OneLogin, or Google
      </Body1>
    </div>
  );
};

export default Login;
