import {
  confirmEvmWalletCreate,
  createEvmWallet,
} from 'actions/evmAccounts';
import CheckBoxPanel from 'components/form/CheckBoxPanel';
import EllipticButton from 'components/form/EllipticButton';
import Separator from 'components/ui/Separator';
import * as Clipboard from 'expo-clipboard';
import {useAppDispatch} from 'hooks/redux';
import React, {useState} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Toast from 'react-native-root-toast';
import {useNavigation} from '@react-navigation/native';
import {Chain, useChainContext} from 'src/context/multichain.context';
import {Theme, useThemeContext} from 'src/context/theme.context';
import {getColors} from 'src/styles/colors';
import {MARGIN_PADDING} from 'src/styles/spacing';
import {button_link_primary_medium} from 'src/styles/typography';
import {translate} from 'utils/localize';
import {requestFreshAuth} from 'utils/secret-auth.utils';

/** Extension parity: Create a new EVM wallet (CREATE_EVM_WALLET). */
const CreateEvmWallet = () => {
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const {setChain} = useChainContext();
  const {theme} = useThemeContext();
  const {width} = useWindowDimensions();
  const [phrase, setPhrase] = useState<string | null>(null);
  const [phraseVisible, setPhraseVisible] = useState(false);
  const [checkSaved, setCheckSaved] = useState(false);
  const [checkStorage, setCheckStorage] = useState(false);
  const [busy, setBusy] = useState(false);
  const styles = getStyles(theme, width);
  const textColor = {color: getColors(theme).secondaryText};

  const onCreate = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const next = await dispatch(createEvmWallet(12));
      if (next) {
        setPhrase(next);
        setPhraseVisible(false);
        setCheckSaved(false);
        setCheckStorage(false);
      }
    } finally {
      setBusy(false);
    }
  };

  const revealOrCopy = async (intent: 'reveal' | 'copy') => {
    const ok = await requestFreshAuth();
    if (!ok) {
      Toast.show(translate('evm.create.auth_cancelled'));
      return;
    }
    if (intent === 'reveal') {
      setPhraseVisible(true);
      return;
    }
    if (phrase) {
      await Clipboard.setStringAsync(phrase);
      Toast.show(translate('evm.create.copied'));
    }
  };

  const onConfirm = async () => {
    if (!phrase || busy || !checkSaved || !checkStorage) return;
    setBusy(true);
    try {
      const ok = await dispatch(confirmEvmWalletCreate(phrase));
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
      {!phrase ? (
        <>
          <Text style={[styles.caption, textColor]}>
            {translate('evm.add.create_caption')}
          </Text>
          <Separator
            additionalLineStyle={{
              borderColor: getColors(theme).cardBorderColor,
            }}
            height={0}
          />
          <View style={styles.fill} />
          <EllipticButton
            title={
              busy
                ? translate('evm.create.working')
                : translate('evm.add.create')
            }
            onPress={onCreate}
            disabled={busy}
          />
        </>
      ) : (
        <>
          <Text style={[styles.caption, textColor]}>
            {translate('evm.create.backup')}
          </Text>
          {phraseVisible ? (
            <Text style={textColor} selectable>
              {phrase}
            </Text>
          ) : (
            <EllipticButton
              title={translate('evm.create.auth_to_view')}
              onPress={() => void revealOrCopy('reveal')}
              disabled={busy}
            />
          )}
          {phraseVisible && (
            <EllipticButton
              title={translate('evm.create.copy')}
              onPress={() => void revealOrCopy('copy')}
              disabled={busy}
            />
          )}
          <CheckBoxPanel
            title="evm.create.verify_saved"
            checked={checkSaved}
            onPress={() => setCheckSaved(!checkSaved)}
            smallText
          />
          <CheckBoxPanel
            title="evm.create.verify_storage"
            checked={checkStorage}
            onPress={() => setCheckStorage(!checkStorage)}
            smallText
          />
          <EllipticButton
            title={translate('common.submit')}
            onPress={onConfirm}
            disabled={busy || !checkSaved || !checkStorage}
          />
          <EllipticButton
            title={translate('common.cancel')}
            onPress={() => {
              setPhrase(null);
              setPhraseVisible(false);
            }}
            disabled={busy}
          />
        </>
      )}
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
  });

export default CreateEvmWallet;
