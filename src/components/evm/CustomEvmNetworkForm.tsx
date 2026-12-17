import EllipticButton from 'components/form/EllipticButton';
import OperationInput from 'components/form/OperationInput';
import React, {useState} from 'react';
import {Pressable, StyleSheet, Switch, Text, View} from 'react-native';
import {useThemeContext} from 'src/context/theme.context';
import {PRIMARY_RED_COLOR, getColors} from 'src/styles/colors';
import {body_primary_body_2} from 'src/styles/typography';
import {
  CustomEvmNetworkError,
  addCustomEvmNetwork,
} from 'utils/evm/evm-network.utils';
import {EvmChainQrFormValues} from 'utils/evm/evm-chain-qr.utils';
import {translate} from 'utils/localize';

const errorKey = (code: string) => {
  if (code === 'rpc_mismatch') {
    return 'evm.network.custom.error_rpc_unreachable';
  }
  switch (code) {
    case 'name':
    case 'symbol':
    case 'rpc':
    case 'rpc_duplicate':
    case 'rpc_unreachable':
    case 'chain_id':
    case 'duplicate':
    case 'default_exists':
    case 'explorer':
      return `evm.network.custom.error_${code}`;
    default:
      return 'evm.network.custom.error_generic';
  }
};

/**
 * Manual custom-chain setup. Every RPC must report the entered chain ID
 * before the network is saved.
 */
export default function CustomEvmNetworkForm({
  onCancel,
  onSaved,
  initial,
}: {
  onCancel: () => void;
  onSaved: () => void;
  /** Scanned settings. The user still reviews and saves them. */
  initial?: EvmChainQrFormValues;
}) {
  const {theme} = useThemeContext();
  const colors = getColors(theme);
  const [name, setName] = useState(initial?.name ?? '');
  const [chainId, setChainId] = useState(initial?.chainId ?? '');
  const [symbol, setSymbol] = useState(initial?.symbol ?? '');
  const [rpcUrls, setRpcUrls] = useState(
    initial?.rpcUrls?.length ? initial.rpcUrls : [''],
  );
  const [explorerUrl, setExplorerUrl] = useState(initial?.explorerUrl ?? '');
  const [testnet, setTestnet] = useState(initial?.testnet ?? false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await addCustomEvmNetwork({
        name,
        symbol,
        chainId,
        rpcUrls,
        explorerUrl,
        testnet,
      });
      onSaved();
    } catch (err) {
      const code = err instanceof CustomEvmNetworkError ? err.code : 'generic';
      setError(translate(errorKey(code)));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View>
      <Text style={[styles.caption, {color: colors.secondaryText}]}>
        {translate('evm.network.custom.caption')}
      </Text>
      <OperationInput
        labelInput={translate('evm.network.custom.name')}
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
      />
      <OperationInput
        labelInput={translate('evm.network.custom.chain_id')}
        value={chainId}
        onChangeText={setChainId}
        autoCapitalize="none"
      />
      <OperationInput
        labelInput={translate('evm.network.custom.symbol')}
        value={symbol}
        onChangeText={setSymbol}
        autoCapitalize="characters"
      />
      <Text style={[styles.rpcLabel, {color: colors.primaryText}]}>
        {translate('evm.network.custom.rpc')}
      </Text>
      {rpcUrls.map((url, index) => (
        <View key={index} style={styles.rpcRow}>
          <View style={styles.rpcInput}>
            <OperationInput
              value={url}
              onChangeText={(value) =>
                setRpcUrls((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index ? value : item,
                  ),
                )
              }
              placeholder={translate('evm.network.custom.rpc_placeholder')}
              autoCapitalize="none"
            />
          </View>
          {rpcUrls.length > 1 ? (
            <Pressable
              onPress={() =>
                setRpcUrls((current) =>
                  current.filter((_, itemIndex) => itemIndex !== index),
                )
              }
              accessibilityRole="button"
              accessibilityLabel={translate('evm.network.custom.remove_rpc')}>
              <Text style={styles.remove}>
                {translate('evm.network.custom.remove_rpc')}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ))}
      <Pressable
        onPress={() => setRpcUrls((current) => [...current, ''])}
        accessibilityRole="button">
        <Text style={[styles.link, {color: colors.primaryText}]}>
          {translate('evm.network.custom.add_rpc')}
        </Text>
      </Pressable>
      <OperationInput
        labelInput={translate('evm.network.custom.explorer')}
        value={explorerUrl}
        onChangeText={setExplorerUrl}
        autoCapitalize="none"
      />
      <View style={styles.testnetRow}>
        <Text style={[styles.rpcLabel, {color: colors.primaryText}]}>
          {translate('evm.network.custom.testnet')}
        </Text>
        <Switch value={testnet} onValueChange={setTestnet} />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <EllipticButton
        title={translate('evm.network.custom.save')}
        onPress={() => {
          void save();
        }}
        isLoading={saving}
        disabled={saving}
      />
      <Pressable onPress={onCancel} accessibilityRole="button">
        <Text style={[styles.cancel, {color: colors.secondaryText}]}>
          {translate('evm.network.custom.cancel')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: {
    ...body_primary_body_2,
    marginBottom: 12,
  },
  rpcLabel: {
    ...body_primary_body_2,
    marginBottom: 4,
  },
  rpcRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rpcInput: {
    flex: 1,
  },
  remove: {
    ...body_primary_body_2,
    color: PRIMARY_RED_COLOR,
    marginLeft: 8,
  },
  link: {
    ...body_primary_body_2,
    marginBottom: 12,
  },
  testnetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
