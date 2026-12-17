import EllipticButton from 'components/form/EllipticButton';
import OperationInput from 'components/form/OperationInput';
import React, {useCallback, useEffect, useState} from 'react';
import {Alert, Pressable, StyleSheet, Switch, Text, View} from 'react-native';
import {useThemeContext} from 'src/context/theme.context';
import {PRIMARY_RED_COLOR, getColors} from 'src/styles/colors';
import {body_primary_body_2} from 'src/styles/typography';
import {EvmNetwork} from 'utils/evm/evm-network.utils';
import {
  EvmRpcEditError,
  EvmRpcEndpoint,
  addEvmCustomRpc,
  getActiveEvmRpcUrl,
  getEvmRpcAuto,
  isInsecureEvmRpcUrl,
  listEvmRpcEndpoints,
  removeEvmCustomRpc,
  setActiveEvmRpc,
  setEvmRpcAuto,
} from 'utils/evm/evm-rpc.utils';
import {translate} from 'utils/localize';

const displayRpc = (url: string) => url.replace(/^https?:\/\//i, '');

/**
 * RPC node controls for the selected network. Matches the extension:
 * automatic switching is on by default, and a new URL is saved only after
 * it reports this chain's id.
 */
export default function EvmRpcNodes({
  network,
  onClose,
}: {
  network: EvmNetwork;
  onClose: () => void;
}) {
  const {theme} = useThemeContext();
  const colors = getColors(theme);
  const [auto, setAuto] = useState(true);
  const [endpoints, setEndpoints] = useState<EvmRpcEndpoint[]>([]);
  const [activeUrl, setActiveUrl] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [url, setUrl] = useState('');
  const [setAsActive, setSetAsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    const [nextAuto, nextEndpoints, nextActive] = await Promise.all([
      getEvmRpcAuto(network.chainId),
      listEvmRpcEndpoints(network),
      getActiveEvmRpcUrl(network),
    ]);
    setAuto(nextAuto);
    setEndpoints(nextEndpoints);
    setActiveUrl(nextActive);
  }, [network]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const onToggleAuto = async (enabled: boolean) => {
    setAuto(enabled);
    await setEvmRpcAuto(network.chainId, enabled);
    if (enabled) setAdding(false);
  };

  const onSelect = async (endpoint: EvmRpcEndpoint) => {
    await setActiveEvmRpc(network, endpoint.url);
    setActiveUrl(endpoint.url);
  };

  const saveUrl = async (nextUrl: string) => {
    setSaving(true);
    setError(null);
    try {
      await addEvmCustomRpc(network, nextUrl, {setActive: setAsActive});
      setUrl('');
      setSetAsActive(false);
      setAdding(false);
      await reload();
      if (setAsActive) setActiveUrl(nextUrl.trim());
    } catch (err) {
      const code = err instanceof EvmRpcEditError ? err.code : 'rpc';
      setError(
        translate(
          code === 'duplicate'
            ? 'evm.network.rpc.already_in_list'
            : code === 'invalid_chain'
              ? 'evm.network.rpc.invalid_chain'
              : 'evm.network.rpc.invalid_url',
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const onSave = () => {
    const trimmed = url.trim();
    if (isInsecureEvmRpcUrl(trimmed)) {
      Alert.alert(
        translate('evm.network.rpc.title'),
        translate('evm.network.rpc.http_warning'),
        [
          {text: translate('evm.network.custom.cancel'), style: 'cancel'},
          {
            text: translate('evm.network.rpc.save'),
            onPress: () => {
              void saveUrl(trimmed);
            },
          },
        ],
      );
      return;
    }
    void saveUrl(trimmed);
  };

  return (
    <View>
      <Text style={[styles.hint, {color: colors.secondaryText}]}>
        {translate('evm.network.rpc.auto_hint')}
      </Text>
      <View style={styles.autoRow}>
        <Text style={[styles.label, {color: colors.primaryText}]}>
          {translate('evm.network.rpc.auto')}
        </Text>
        <Switch
          value={auto}
          onValueChange={(value) => {
            void onToggleAuto(value);
          }}
        />
      </View>
      {!auto
        ? endpoints.map((endpoint) => {
            const selected = endpoint.url === activeUrl;
            return (
              <View key={endpoint.url} style={styles.row}>
                <Pressable
                  style={styles.rowLabelWrap}
                  onPress={() => {
                    void onSelect(endpoint);
                  }}>
                  <Text
                    style={[
                      styles.label,
                      {color: colors.primaryText},
                      selected && styles.selected,
                    ]}>
                    {displayRpc(endpoint.url)}
                  </Text>
                </Pressable>
                {!endpoint.isDefault && !selected ? (
                  <Pressable
                    onPress={() => {
                      void removeEvmCustomRpc(network, endpoint.url).then(reload);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={translate('evm.network.custom.delete')}>
                    <Text style={styles.delete}>
                      {translate('evm.network.custom.delete')}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })
        : null}
      {!auto && !adding ? (
        <Pressable onPress={() => setAdding(true)} accessibilityRole="button">
          <Text style={[styles.link, {color: colors.primaryText}]}>
            {translate('evm.network.rpc.add_text')}
          </Text>
        </Pressable>
      ) : null}
      {!auto && adding ? (
        <View>
          <Text style={[styles.label, {color: colors.primaryText}]}>
            {translate('evm.network.rpc.add_text')}
          </Text>
          <OperationInput
            labelInput={translate('evm.network.rpc.title')}
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            placeholder="https://"
          />
          <View style={styles.autoRow}>
            <Text style={[styles.label, {color: colors.primaryText}]}>
              {translate('evm.network.rpc.set_active')}
            </Text>
            <Switch value={setAsActive} onValueChange={setSetAsActive} />
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <EllipticButton
            title={translate('evm.network.rpc.save')}
            onPress={onSave}
            isLoading={saving}
            disabled={saving}
          />
        </View>
      ) : null}
      <Pressable onPress={onClose} accessibilityRole="button">
        <Text style={[styles.cancel, {color: colors.secondaryText}]}>
          {translate('evm.network.custom.cancel')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {
    ...body_primary_body_2,
    marginBottom: 12,
  },
  autoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  label: {
    ...body_primary_body_2,
    flexShrink: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  rowLabelWrap: {
    flex: 1,
  },
  selected: {
    fontWeight: '700',
  },
  delete: {
    ...body_primary_body_2,
    color: PRIMARY_RED_COLOR,
    marginLeft: 8,
  },
  link: {
    ...body_primary_body_2,
    marginBottom: 12,
  },
  error: {
    ...body_primary_body_2,
    color: PRIMARY_RED_COLOR,
    marginBottom: 12,
  },
  cancel: {
    ...body_primary_body_2,
    textAlign: 'center',
    marginTop: 12,
  },
});
