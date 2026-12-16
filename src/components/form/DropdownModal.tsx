import Icon from 'components/hive/Icon';
import Separator from 'components/ui/Separator';
import SlidingOverlay from 'components/ui/SlidingOverlay';
import * as Clipboard from 'expo-clipboard';
import React, {
  ReactElement,
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Pressable,
  FlatList as RNFlatList,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import DraggableFlatList, {
  DragEndParams,
} from 'react-native-draggable-flatlist';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import SimpleToast from 'react-native-root-toast';
import {Theme, useThemeContext} from 'src/context/theme.context';
import {Icons} from 'src/enums/icons.enum';
import {Dimensions} from 'src/interfaces/common.interface';
import {getCardStyle} from 'src/styles/card';
import {PRIMARY_RED_COLOR, getColors} from 'src/styles/colors';
import {inputStyle} from 'src/styles/input';
import {LABEL_INDENT_SPACE, MIN_SEPARATION_ELEMENTS} from 'src/styles/spacing';
import {
  FontPoppinsName,
  getFontSizeSmallDevices,
  title_primary_body_2,
} from 'src/styles/typography';
import {translate} from 'utils/localize';
import CustomSearchBar from './CustomSearchBar';
export interface DropdownModalItem {
  value: string;
  label?: string;
  removable?: boolean;
  icon?: React.ReactNode;
  /** When set, copy uses this instead of `value` (e.g. raw address vs prefixed id). */
  copyValue?: string;
}
interface Props {
  list: DropdownModalItem[];
  selected: string | DropdownModalItem;
  onSelected: (itemValue: DropdownModalItem) => void;
  onRemove?: (item: string) => void;
  addExtraHeightFromElements?: number;
  additionalTextStyle?: StyleProp<TextStyle>;
  additionalItemLabelTextStyle?: StyleProp<TextStyle>;
  additionalTitleTextStyle?: StyleProp<TextStyle>;
  dropdownIconScaledSize?: Dimensions;
  additionalDropdowContainerStyle?: StyleProp<ViewStyle>;
  additionalMainContainerDropdown?: StyleProp<ViewStyle>;
  additionalListExpandedContainerStyle?: StyleProp<ViewStyle>;
  additionalOverlayStyle?: StyleProp<ViewStyle>;
  additionalLineStyle?: StyleProp<ViewStyle>;
  dropdownTitle?: string;
  removeDropdownTitleIndent?: boolean;
  enableSearch?: boolean;
  bottomLabelInfo?: string;
  showSelectedIcon?: boolean;
  copyButtonValue?: boolean;
  selectedBgColor?: string;
  drawLineBellowSelectedItem?: boolean;
  hideLabel?: boolean;
  canBeReordered?: boolean;
  onReorder?: (reorderedList: DropdownModalItem[]) => void;
  iconAsText?: boolean;
  /** Rendered beside search / above the expanded list (e.g. type filters). */
  overlayHeader?: React.ReactNode;
  /** Rendered under the expanded list. Pin outside the scroll area when pinOverlayFooter. */
  overlayFooter?: (helpers: {close: () => void}) => React.ReactNode;
  /** Keep footer visible under a scrolling list (extension account selector). */
  pinOverlayFooter?: boolean;
  /** Card rows with selected highlight (extension account selector). */
  listItemVariant?: 'default' | 'card';
  /** Optional per-row manage action (gear). */
  onManageItem?: (item: DropdownModalItem) => void;
}

const DropdownModal = ({
  iconAsText,
  selected,
  list,
  additionalTextStyle,
  dropdownIconScaledSize,
  additionalDropdowContainerStyle,
  dropdownTitle,
  additionalTitleTextStyle,
  removeDropdownTitleIndent,
  additionalMainContainerDropdown,
  enableSearch,
  onSelected,
  bottomLabelInfo,
  showSelectedIcon,
  copyButtonValue,
  selectedBgColor,
  addExtraHeightFromElements,
  onRemove,
  additionalItemLabelTextStyle,
  hideLabel,
  canBeReordered,
  onReorder,
  overlayHeader,
  overlayFooter,
  pinOverlayFooter = false,
  listItemVariant = 'default',
  onManageItem,
}: Props) => {
  const dropdownContainerRef = useRef<View>(null);
  const [dropdownPageY, setDropdownPageY] = useState(0);
  const [isListExpanded, setIsListExpanded] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [filteredDropdownList, setFilteredDropdownList] =
    useState<DropdownModalItem[]>(list);
  const [isDragging, setIsDragging] = useState(false);
  /** Explicit height for DraggableFlatList inside Modal (flex alone often yields 0-height rows). */
  const [pinnedListHeight, setPinnedListHeight] = useState(0);
  const {theme} = useThemeContext();
  const {width, height} = useWindowDimensions();

  const styles = getStyles(
    dropdownPageY,
    width,
    height,
    theme,
    addExtraHeightFromElements,
  );
  useEffect(() => {
    if (searchValue.trim().length > 0) {
      const needle = searchValue.toLowerCase();
      const tempList = [...list];
      setFilteredDropdownList(
        tempList.filter((item) => {
          const label = (item.label ?? '').toLowerCase();
          const value = (item.value ?? '').toLowerCase();
          const copyValue = (item.copyValue ?? '').toLowerCase();
          return (
            label.includes(needle) ||
            value.includes(needle) ||
            copyValue.includes(needle)
          );
        }),
      );
    } else {
      setFilteredDropdownList(list);
    }
  }, [searchValue, list]);

  const onHandleSelectedItem = useCallback(
    (item: DropdownModalItem) => {
      // Fire selection immediately to avoid delays during animations or heavy renders
      onSelected(item);
      setIsListExpanded(false);
      onReorder?.([...filteredDropdownList]);
    },
    [onSelected, onReorder, filteredDropdownList],
  );

  // No deferral needed; selection is applied immediately in onHandleSelectedItem

  const onHandleCopyValue = (username: string) => {
    console.log('here', username);
    Clipboard.setStringAsync(username);
    SimpleToast.show(translate('toast.copied_username'), {
      duration: SimpleToast.durations.LONG,
    });
  };

  const onHandleCopyValueCb = useCallback(
    (value: string) => () => onHandleCopyValue(value),
    [onHandleCopyValue],
  );
  const onRemoveCb = useCallback(
    (value: string) => () => onRemove && onRemove(value),
    [onRemove],
  );
  const dragCb = useCallback((drag: any) => () => drag && drag(), []);

  // Helper function to compare selected and item by value/label (robust, handles undefined)
  function isItemSelected(
    selected: string | DropdownModalItem | undefined,
    item: DropdownModalItem | undefined,
  ) {
    if (!selected || !item) return false;
    if (typeof selected === 'object' && selected !== null) {
      if (selected.value !== undefined && item.value !== undefined) {
        return selected.value === item.value;
      }
      if (selected.label !== undefined && item.label !== undefined) {
        return selected.label === item.label;
      }
      return false;
    }
    return selected === item.value || selected === item.label;
  }

  const renderIcons = useCallback(
    (item: DropdownModalItem, drag: any) => {
      const matchingSelected = isItemSelected(selected, item);
      const actionColor =
        listItemVariant === 'card' && matchingSelected
          ? '#fff'
          : PRIMARY_RED_COLOR;
      const showTrailing =
        showSelectedIcon || copyButtonValue || canBeReordered || !!onManageItem;

      return showTrailing ? (
        <View
          style={[
            styles.flexRow,
            {
              marginLeft: MIN_SEPARATION_ELEMENTS,
            },
          ]}>
          {matchingSelected && listItemVariant !== 'card' ? (
            <View style={{width: 20}}>
              {
                <Icon
                  name={Icons.CHECK}
                  theme={theme}
                  width={18}
                  height={18}
                  strokeWidth={1.5}
                  color={PRIMARY_RED_COLOR}
                />
              }
            </View>
          ) : null}
          {onManageItem && (
            <Pressable
              onPress={(e) => {
                // @ts-ignore
                e?.stopPropagation?.();
                onManageItem(item);
                setIsListExpanded(false);
              }}
              hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
              style={{marginLeft: 9, padding: 6}}
              testID={`dropdown-manage-${item.value}`}>
              <Icon
                theme={theme}
                name={Icons.SETTINGS}
                width={16}
                height={16}
                strokeWidth={2}
                color={actionColor}
              />
            </Pressable>
          )}
          {copyButtonValue && (
            <Pressable
              onPress={(e) => {
                // Prevent parent row press
                // @ts-ignore - stopPropagation may not exist on some RN platforms
                e?.stopPropagation?.();
                onHandleCopyValueCb(item.copyValue ?? item.value)();
              }}
              hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
              style={{marginLeft: 9, padding: 6}}>
              <Icon
                theme={theme}
                name={Icons.COPY}
                width={16}
                height={16}
                strokeWidth={2}
                color={actionColor}
              />
            </Pressable>
          )}
          {drag && canBeReordered && (
            <Pressable
              onPressIn={(e) => {
                // @ts-ignore
                e?.stopPropagation?.();
                dragCb(drag)();
              }}
              hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
              style={{marginLeft: 9, padding: 6}}>
              <Icon
                name={Icons.DRAG}
                theme={theme}
                width={16}
                height={16}
                strokeWidth={2}
                color={actionColor}
              />
            </Pressable>
          )}
        </View>
      ) : null;
    },
    [
      selected,
      showSelectedIcon,
      copyButtonValue,
      theme,
      canBeReordered,
      dragCb,
      onManageItem,
      onHandleCopyValueCb,
      listItemVariant,
    ],
  );

  // Memoized DropdownItem
  const DropdownItem = memo(function DropdownItem({
    item,
    index,
    drag,
    isActive,
    selected,
    selectedBgColor,
    theme,
    width,
    additionalItemLabelTextStyle,
    onRemoveCb,
    renderIcons,
    listLength,
  }: {
    item: DropdownModalItem;
    index: number;
    drag?: () => void;
    isActive: boolean;
    selected: string | DropdownModalItem;
    selectedBgColor?: string;
    theme: Theme;
    width: number;
    additionalItemLabelTextStyle?: StyleProp<TextStyle>;
    onRemoveCb: (value: string) => () => void;
    renderIcons: (item: DropdownModalItem, drag: any) => React.ReactNode | null;
    listLength: number;
  }) {
    const showSelectedBgOnItem =
      selectedBgColor && isItemSelected(selected, item);
    const bgStyle = showSelectedBgOnItem
      ? ({backgroundColor: selectedBgColor} as ViewStyle)
      : null;
    const innerContainerStyle = {
      flexDirection: 'row',
      justifyContent: 'space-between',
      width: item.removable ? '100%' : 'auto',
      alignItems: 'center',
      alignContent: 'center',
    } as ViewStyle;
    const innerContainerBgStyle = selectedBgColor
      ? ({paddingHorizontal: 10, alignContent: 'space-between'} as ViewStyle)
      : undefined;
    const labelTextStyle = showSelectedBgOnItem
      ? ({color: 'white'} as ViewStyle)
      : ({marginLeft: MIN_SEPARATION_ELEMENTS} as ViewStyle);

    const isCard = listItemVariant === 'card';
    const isSelected = isItemSelected(selected, item);
    const cardSelected = isCard && isSelected;

    return (
      <View style={[{paddingVertical: isCard ? 4 : 4}]}>
        <Pressable
          onPress={onHandleSelectedItem.bind(null, item)}
          hitSlop={{top: 10, bottom: 10, left: 8, right: 8}}
          style={[
            styles.dropdownItem,
            isCard && styles.dropdownItemCard,
            isCard && {
              borderColor: cardSelected
                ? PRIMARY_RED_COLOR
                : getColors(theme).cardBorderColor,
              backgroundColor: cardSelected
                ? PRIMARY_RED_COLOR
                : getColors(theme).secondaryCardBgColor,
            },
            !isCard && bgStyle,
          ]}>
          <View style={[innerContainerStyle, !isCard && innerContainerBgStyle]}>
            {iconAsText ? (
              <Text style={{fontSize: 16}}>{item.icon}</Text>
            ) : (
              item.icon
            )}
            <Text
              style={[
                inputStyle(theme, width).input,
                isCard
                  ? {
                      marginLeft: 10,
                      flexShrink: 1,
                      color: cardSelected
                        ? '#fff'
                        : getColors(theme).primaryText,
                    }
                  : labelTextStyle,
                !isCard && {marginLeft: 10},
                additionalItemLabelTextStyle,
              ]}
              numberOfLines={1}>
              {item.label}
            </Text>
            {item.removable && (
              <Icon
                theme={theme}
                name={Icons.REMOVE}
                onPress={onRemoveCb(item.value)}
                color={
                  showSelectedBgOnItem || cardSelected
                    ? 'white'
                    : PRIMARY_RED_COLOR
                }
              />
            )}
          </View>
          {typeof item === 'object' ? renderIcons(item, drag) : null}
        </Pressable>
        {!isCard && index !== listLength - 1 && (
          <Separator
            additionalLineStyle={{
              borderColor: getCardStyle(theme).borderTopCard.borderColor,
            }}
            height={0}
          />
        )}
      </View>
    );
  });

  // Extracted PossiblyDraggableFlatList as a separate component
  const PossiblyDraggableFlatList = React.memo(
    ({
      canBeReordered,
      onDragEnd,
      renderDraggableItem,
      renderFlatItem,
      filteredDropdownList,
      ...props
    }: {
      canBeReordered: boolean;
      onDragEnd?: (data: DragEndParams<DropdownModalItem>) => void;
      renderDraggableItem: ({
        item,
        drag,
        getIndex,
        isActive,
      }: any) => ReactElement;
      renderFlatItem: ({item, index}: any) => ReactElement;
      filteredDropdownList: DropdownModalItem[];
      [key: string]: any;
    }) => {
      const listStyle = props.style;
      const containerStyle = props.containerStyle;
      if (canBeReordered) {
        return (
          <GestureHandlerRootView
            style={containerStyle ?? {flex: 1, minHeight: 0}}>
            <DraggableFlatList
              {...props}
              activationDistance={16}
              onDragEnd={onDragEnd}
              data={filteredDropdownList}
              renderItem={renderDraggableItem}
              keyExtractor={(item) => item.value}
              style={listStyle}
              containerStyle={containerStyle}
            />
          </GestureHandlerRootView>
        );
      }
      // Use RN FlatList for better press reliability
      return (
        <RNFlatList
          {...props}
          data={filteredDropdownList}
          renderItem={renderFlatItem}
          keyExtractor={(item) => item.value}
          keyboardShouldPersistTaps="always"
          style={listStyle}
        />
      );
    },
  );

  // Memoized renderDraggableItem
  const renderDraggableItem = useCallback(
    ({
      item,
      drag,
      getIndex,
      isActive,
    }: {
      item: DropdownModalItem;
      drag?: () => void;
      getIndex: () => number;
      isActive: boolean;
    }) => (
      <DropdownItem
        item={item}
        index={getIndex()}
        drag={drag}
        isActive={isActive}
        selected={selected}
        selectedBgColor={selectedBgColor}
        theme={theme}
        width={width}
        additionalItemLabelTextStyle={additionalItemLabelTextStyle}
        onRemoveCb={onRemoveCb}
        renderIcons={renderIcons}
        listLength={filteredDropdownList.length}
      />
    ),
    [
      selected,
      selectedBgColor,
      theme,
      width,
      additionalItemLabelTextStyle,
      onRemoveCb,
      renderIcons,
      filteredDropdownList.length,
    ],
  );
  // Memoized renderFlatItem
  const renderFlatItem = useCallback(
    ({item, index}: {item: DropdownModalItem; index: number}) => (
      <DropdownItem
        item={item}
        index={index}
        isActive={false}
        selected={selected}
        selectedBgColor={selectedBgColor}
        theme={theme}
        width={width}
        additionalItemLabelTextStyle={additionalItemLabelTextStyle}
        onRemoveCb={onRemoveCb}
        renderIcons={renderIcons}
        listLength={filteredDropdownList.length}
      />
    ),
    [
      selected,
      selectedBgColor,
      theme,
      width,
      additionalItemLabelTextStyle,
      onRemoveCb,
      renderIcons,
      filteredDropdownList.length,
    ],
  );

  const renderSelectedValue = (showOpened?: boolean) => (
    <Pressable
      onPress={() => {
        setIsListExpanded(!isListExpanded);
      }}
      style={[
        getCardStyle(theme).defaultCardItem,
        styles.dropdownContainer,
        additionalDropdowContainerStyle,
        showOpened
          ? {
              backgroundColor: getColors(theme).secondaryCardBgColor,
            }
          : undefined,
      ]}>
      {typeof selected === 'string' ? (
        <Text
          style={[
            inputStyle(theme, width).input,
            {flex: 1},
            additionalTextStyle,
          ]}
          numberOfLines={1}>
          {selected}
        </Text>
      ) : (
        <View style={[styles.flexRow, {flex: 1}]}>
          {iconAsText ? (
            <Text style={{fontSize: 16}}>{selected.icon}</Text>
          ) : (
            <View>{selected.icon}</View>
          )}
          <Text
            numberOfLines={1}
            style={[
              inputStyle(theme, width).input,
              styles.marginLeft,
              {flex: 1},
              additionalTextStyle,
            ]}>
            {selected.label}
          </Text>
        </View>
      )}
      <Icon
        name={Icons.EXPAND}
        theme={theme}
        additionalContainerStyle={[
          styles.marginLeft,
          showOpened ? undefined : styles.rotateIcon,
        ]}
        {...dropdownIconScaledSize}
        color={PRIMARY_RED_COLOR}
      />
    </Pressable>
  );

  return (
    <>
      <View style={additionalMainContainerDropdown}>
        {dropdownTitle && !hideLabel && (
          <Text
            style={[
              inputStyle(theme, width).label,
              additionalTitleTextStyle,
              removeDropdownTitleIndent ? undefined : styles.indent,
            ]}>
            {translate(dropdownTitle)}
          </Text>
        )}
        <View ref={dropdownContainerRef}>{renderSelectedValue()}</View>
        {bottomLabelInfo && (
          <Text
            style={[
              styles.textBase,
              styles.italic,
              styles.smallerText,
              styles.positionAbsolute,
            ]}>
            {bottomLabelInfo}
          </Text>
        )}
      </View>
      {isListExpanded ? (
        <SlidingOverlay
          showOverlay={isListExpanded}
          setShowOverlay={(isOpen) => {
            setIsListExpanded(isOpen);
            if (!isOpen) {
              setPinnedListHeight(0);
              // Only persist order when the visible list is a full reorderable set.
              if (
                filteredDropdownList.length > 0 &&
                filteredDropdownList.length === list.length
              ) {
                onReorder?.([...filteredDropdownList]);
              }
            }
          }}
          title={dropdownTitle}
          maxHeightPercent={overlayFooter ? 0.75 : 0.6}
          fillHeight={pinOverlayFooter}>
          {(enableSearch || overlayHeader) && (
            <View style={styles.filtersRow}>
              {enableSearch && (
                <CustomSearchBar
                  theme={theme}
                  value={searchValue}
                  onChangeText={(text) => setSearchValue(text)}
                  additionalContainerStyle={[
                    styles.searchContainer,
                    styles.searchInFiltersRow,
                  ]}
                />
              )}
              {overlayHeader}
            </View>
          )}
          <View
            style={
              pinOverlayFooter ? styles.listAreaPinned : styles.listArea
            }
            onLayout={(event) => {
              if (!pinOverlayFooter) return;
              const next = Math.floor(event.nativeEvent.layout.height);
              if (next > 0 && next !== pinnedListHeight) {
                setPinnedListHeight(next);
              }
            }}>
            <PossiblyDraggableFlatList
              canBeReordered={canBeReordered}
              keyboardDismissMode="on-drag"
              keyboardShouldPersistTaps="always"
              scrollEnabled={true}
              initialNumToRender={12}
              maxToRenderPerBatch={12}
              windowSize={7}
              style={
                pinOverlayFooter
                  ? {
                      height:
                        pinnedListHeight > 0
                          ? pinnedListHeight
                          : Math.max(220, Math.floor(height * 0.45)),
                    }
                  : undefined
              }
              containerStyle={
                pinOverlayFooter
                  ? {
                      height:
                        pinnedListHeight > 0
                          ? pinnedListHeight
                          : Math.max(220, Math.floor(height * 0.45)),
                    }
                  : undefined
              }
              contentContainerStyle={
                filteredDropdownList.length === 0
                  ? {flexGrow: 1}
                  : {paddingBottom: 4}
              }
              ListHeaderComponent={
                listItemVariant === 'card' ? null : <Separator />
              }
              ListFooterComponent={
                pinOverlayFooter ? (
                  <Separator height={12} />
                ) : (
                  <View>
                    <Separator height={16} />
                    {overlayFooter?.({
                      close: () => setIsListExpanded(false),
                    })}
                    <Separator height={24} />
                  </View>
                )
              }
              ListEmptyComponent={
                <View
                  style={[
                    {
                      flexGrow: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginTop: 16,
                    },
                  ]}>
                  <Text style={[inputStyle(theme, width).label]}>
                    {translate('wallet.operations.token_settings.empty_results')}
                  </Text>
                </View>
              }
              data={filteredDropdownList}
              filteredDropdownList={filteredDropdownList}
              scrollToOverflowEnabled
              onDragEnd={({data}) => {
                setFilteredDropdownList([...data]);
              }}
              renderDraggableItem={renderDraggableItem}
              renderFlatItem={renderFlatItem}
            />
          </View>
          {pinOverlayFooter && overlayFooter ? (
            <View style={styles.pinnedFooter}>
              <Separator
                additionalLineStyle={{
                  borderColor: getColors(theme).cardBorderColor,
                }}
                height={0}
              />
              {overlayFooter({
                close: () => setIsListExpanded(false),
              })}
            </View>
          ) : null}
        </SlidingOverlay>
      ) : null}
    </>
  );
};

const getStyles = (
  dropdownPageY: number,
  width: number,
  height: number,
  theme: Theme,
  addExtraY?: number,
) =>
  StyleSheet.create({
    textBase: {
      color: getColors(theme).secondaryText,
      ...title_primary_body_2,
      fontSize: getFontSizeSmallDevices(
        width,
        {...title_primary_body_2}.fontSize,
      ),
    },
    rotateIcon: {
      transform: [{rotateX: '180deg'}],
    },
    flexRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexGrow: 1,
      justifyContent: 'flex-end',
    },
    marginLeft: {
      marginLeft: 8,
    },
    dropdownContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      height: 48,
      marginBottom: 0,
      borderRadius: 25,
      zIndex: 30,
      paddingVertical: 0,
      marginTop: 0,
      paddingTop: 0,
    },
    dropdownItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 6,
      marginTop: 6,
    },
    dropdownItemCard: {
      marginBottom: 4,
      marginTop: 4,
      minHeight: 44,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderRadius: 16,
    },
    filtersRow: {
      flexDirection: 'row',
      alignItems: 'center',
      columnGap: 10,
      marginBottom: 8,
      flexShrink: 0,
    },
    searchInFiltersRow: {
      flex: 1,
      minWidth: 0,
      marginBottom: 0,
      height: 40,
    },
    listArea: {
      flexShrink: 1,
    },
    listAreaPinned: {
      flex: 1,
      minHeight: 0,
    },
    pinnedFooter: {
      flexShrink: 0,
      paddingTop: 4,
    },
    smallerText: {
      fontSize: 12,
    },
    indent: {
      marginLeft: LABEL_INDENT_SPACE,
    },
    searchContainer: {
      borderColor: getColors(theme).quaternaryCardBorderColor,
      backgroundColor: getColors(theme).secondaryCardBgColor,
      borderWidth: 1,
      width: 'auto',
      height: 50,
      marginBottom: 5,
    },
    italic: {
      fontFamily: FontPoppinsName.ITALIC,
    },
    positionAbsolute: {
      position: 'absolute',
      bottom: -24,
      alignSelf: 'center',
    },
  });

export default DropdownModal;
