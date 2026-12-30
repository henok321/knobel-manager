import {
  ActionIcon,
  Anchor,
  Container,
  Group,
  Popover,
  SimpleGrid,
  Text,
  Tooltip,
} from '@mantine/core';
import {
  IconBrandGithub,
  IconGitCommit,
  IconLicense,
} from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

import { useGetVersionQuery } from '../../store/api.ts';
import Logo from '../Logo.tsx';

const GITHUB_URL = 'https://github.com/henok321/knobel-manager';
const LICENSE_URL = `${GITHUB_URL}/blob/main/LICENSE`;
const APP_COMMIT = import.meta.env.VITE_COMMIT_SHA || 'dev';
const MUTED =
  'light-dark(var(--mantine-color-gray-7), var(--mantine-color-dark-1))';

const shortCommit = (commit: string) => commit.slice(0, 7);

const CommitLink = ({ commit }: { commit?: string }) => {
  if (!commit) return <Text size="sm">–</Text>;
  if (commit === 'dev')
    return (
      <Text ff="monospace" size="sm">
        dev
      </Text>
    );
  return (
    <Anchor
      ff="monospace"
      href={`${GITHUB_URL}/commit/${commit}`}
      rel="noopener noreferrer"
      size="sm"
      target="_blank"
    >
      {shortCommit(commit)}
    </Anchor>
  );
};

const VersionInfo = () => {
  const { t } = useTranslation();
  const { data: apiVersion } = useGetVersionQuery();

  return (
    <Popover position="top-end" returnFocus shadow="md" trapFocus withArrow>
      <Popover.Target>
        <ActionIcon aria-label={t('common:footer.version.label')}>
          <IconGitCommit size={16} stroke={1.5} />
        </ActionIcon>
      </Popover.Target>
      <Popover.Dropdown>
        <SimpleGrid cols={2} spacing="md" verticalSpacing={4}>
          <Text size="sm">{t('common:footer.version.app')}</Text>
          <CommitLink commit={APP_COMMIT} />
          <Text size="sm">{t('common:footer.version.api')}</Text>
          <CommitLink commit={apiVersion?.commit} />
        </SimpleGrid>
      </Popover.Dropdown>
    </Popover>
  );
};

const Footer = () => {
  const { t } = useTranslation();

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
      <Group gap="xs" justify="space-between" wrap="nowrap">
        <Group gap="xs" miw={0} wrap="nowrap">
          <Logo variant="mark" />
          <Text c={MUTED} size="xs" truncate>
            {t('common:footer.copyright', {
              year: new Date().getFullYear(),
              author: 'Hendrik Brinkmann',
            })}
          </Text>
        </Group>

        <Group gap={4} wrap="nowrap">
          <VersionInfo />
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
