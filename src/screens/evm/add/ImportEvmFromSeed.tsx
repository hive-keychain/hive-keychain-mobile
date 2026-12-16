import {restoreEvmSeed} from 'actions/evmAccounts';
import EllipticButton from 'components/form/EllipticButton';
import OperationInput from 'components/form/OperationInput';
import Separator from 'components/ui/Separator';
import {useAppDispatch} from 'hooks/redux';
import React, {useState} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {Chain, useChainContext} from 'src/context/multichain.context';
import {Theme, useThemeContext} from 'src/context/theme.context';
import {getColors} from 'src/styles/colors';
import {MARGIN_PADDING} from 'src/styles/spacing';
import {button_link_primary_medium} from 'src/styles/typography';
import {translate} from 'utils/localize';

/** Extension parity: Import from seed (IMPORT_EVM_WALLET). */
const ImportEvmFromSeed = () => {
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const {setChain} = useChainContext();
  const {theme} = useThemeContext();
  const {width} = useWindowDimensions();
  const [phrase, setPhrase] = useState('');
  const [busy, setBusy] = useState(false);
  const styles = getStyles(theme, width);
  const textColor = {color: getColors(theme).secondaryText};

  const onSubmit = async () => {
    if (!phrase.trim() || busy) return;
    setBusy(true);
    try {
      const ok = await dispatch(restoreEvmSeed(phrase));
      if (ok) {
        setChain(Chain.EVM);
        navigation.getParent()?.navigate('Wallet' as never);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <Text style={[styles.caption, textColor]}>
        {translate('evm.add.import_seed_caption')}
      </Text>
      <Separator
        additionalLineStyle={{
          borderColor: getColors(theme).cardBorderColor,
        }}
        height={0}
      />
      <OperationInput
        labelInput={translate('evm.add.seed_phrase_label')}
        placeholder={translate('evm.add.seed_phrase_placeholder')}
        value={phrase}
        onChangeText={setPhrase}
        multiline
        numberOfLines={4}
        secureTextEntry
        testID="input-seed-key"
      />
      <View style={styles.fill} />
      <EllipticButton
        title={
          busy ? translate('evm.restore.working') : translate('common.submit')
        }
        onPress={onSubmit}
        disabled={busy || !phrase.trim()}
        style={styles.submit}
      />
    </ScrollView>
  );
};

const getStyles = (_theme: Theme, _width: number) =>
  StyleSheet.create({
    content: {
      flexGrow: 1,
      paddingHorizontal: MARGIN_PADDING,
      paddingTop: 16,
      paddingBottom: 24,
      gap: 12,
    },
    caption: {
      ...button_link_primary_medium,
      fontSize: 14,
      lineHeight: 20,
    },
    fill: {flexGrow: 1, minHeight: 24},
    submit: {marginTop: 8},
  });

export default ImportEvmFromSeed;
