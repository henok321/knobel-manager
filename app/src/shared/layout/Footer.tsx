import {
  ActionIcon,
  Anchor,
  Container,
  Group,
  Text,
  Tooltip,
} from '@mantine/core';
import { IconBrandGithub, IconLicense } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

import { useGetVersionQuery } from '../../store/api.ts';
import Logo from '../Logo.tsx';

const GITHUB_URL = 'https://github.com/henok321/knobel-manager';
const LICENSE_URL = `${GITHUB_URL}/blob/main/LICENSE`;
const APP_COMMIT = import.meta.env.VITE_COMMIT_SHA || 'dev';

const CommitLink = ({ commit }: { commit?: string }) => {
  if (!commit) return '–';
  if (commit === 'dev') return commit;
  return (
    <Anchor
      c="inherit"
      href={`${GITHUB_URL}/commit/${commit}`}
      rel="noopener noreferrer"
      target="_blank"
    >
      {commit.slice(0, 7)}
    </Anchor>
  );
};

const Footer = () => {
  const { t } = useTranslation();
  const { data: apiVersion } = useGetVersionQuery();

  return (
    <Container
      fluid
      p={{ base: 'xs', sm: 'md' }}
      style={{
        backgroundColor:
          'light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-7))',
        borderTop:
          '1px solid light-dark(var(--mantine-color-gray-2), var(--mantine-color-dark-5))',
      }}
    >
      <Group gap="md" justify="space-between" wrap="wrap">
        <Group gap="xs">
          <Logo variant="mark" />
          <Text
            c="light-dark(var(--mantine-color-gray-7), var(--mantine-color-dark-1))"
            size="xs"
          >
            {t('common:footer.copyright', {
              year: new Date().getFullYear(),
              author: 'Hendrik Brinkmann',
            })}
          </Text>
        </Group>

        <Group gap="xs">
          <Text
            c="light-dark(var(--mantine-color-gray-7), var(--mantine-color-dark-1))"
            size="xs"
          >
            {t('common:footer.version.app')} <CommitLink commit={APP_COMMIT} />
            {' · '}
            {t('common:footer.version.api')}{' '}
            <CommitLink commit={apiVersion?.commit} />
          </Text>
          <Tooltip label={t('common:footer.links.github')}>
            <ActionIcon
              aria-label={t('common:footer.links.github')}
              component="a"
              href={GITHUB_URL}
              rel="noopener noreferrer"
              target="_blank"
            >
              <IconBrandGithub size={16} stroke={1.5} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label={t('common:footer.links.license')}>
            <ActionIcon
              aria-label={t('common:footer.links.license')}
              component="a"
              href={LICENSE_URL}
              rel="noopener noreferrer"
              target="_blank"
            >
              <IconLicense size={16} stroke={1.5} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>
    </Container>
  );
};

export default Footer;
