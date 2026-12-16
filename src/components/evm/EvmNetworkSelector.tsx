import {useEvmNetwork} from 'hooks/useEvmNetwork';
import React, {useState} from 'react';
import {Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import {useThemeContext} from 'src/context/theme.context';
import {getCardStyle} from 'src/styles/card';
import {getColors} from 'src/styles/colors';
import {body_primary_body_2} from 'src/styles/typography';
import {EvmNetwork} from 'utils/evm/evm-network.utils';
import {translate} from 'utils/localize';

/**
 * Chain control for the EVM header. Same role as the extension ChainDropdown:
 * pick a setup network; the last choice is restored after a Hive session.
 */
export default function EvmNetworkSelector() {
  const {theme} = useThemeContext();
  const {network, networks, select} = useEvmNetwork();
  const [open, setOpen] = useState(false);
  const colors = getColors(theme);

  const onSelect = (item: EvmNetwork) => {
    void select(item.chainId);
    setOpen(false);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={translate('evm.network.label')}
        onPress={() => setOpen(true)}
        style={[styles.chip, {borderColor: colors.cardBorderColor}]}>
        <Text style={[styles.chipText, {color: colors.primaryText}]}>
          {network.name}
        </Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={[getCardStyle(theme).defaultCardItem, styles.sheet]}>
            <Text style={[styles.title, {color: colors.primaryText}]}>
              {translate('evm.network.label')}
            </Text>
            {networks.map((item) => {
              const selected = item.chainId === network.chainId;
              return (
                <Pressable
                  key={item.chainId}
                  onPress={() => onSelect(item)}
                  style={styles.row}>
                  <Text
                    style={[
                      styles.rowLabel,
                      {color: colors.primaryText},
                      selected && styles.selected,
                    ]}>
                    {item.name}
                    {item.testnet
                      ? ` · ${translate('evm.network.testnet')}`
                      : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
  },
  chipText: {
    ...body_primary_body_2,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  sheet: {
    padding: 16,
    borderRadius: 16,
  },
  title: {
    ...body_primary_body_2,
    marginBottom: 8,
  },
  row: {
    paddingVertical: 12,
  },
  rowLabel: {
    ...body_primary_body_2,
  },
  selected: {
    fontWeight: '700',
  },
});
