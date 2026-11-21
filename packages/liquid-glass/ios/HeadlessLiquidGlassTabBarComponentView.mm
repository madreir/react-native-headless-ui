#import "HeadlessLiquidGlassTabBarComponentView.h"

#import <React/RCTConversions.h>
#import <UIKit/UIKit.h>
#import <react/renderer/components/HeadlessLiquidGlassSpec/ComponentDescriptors.h>
#import <react/renderer/components/HeadlessLiquidGlassSpec/EventEmitters.h>
#import <react/renderer/components/HeadlessLiquidGlassSpec/Props.h>
#import <react/renderer/components/HeadlessLiquidGlassSpec/RCTComponentViewHelpers.h>

using namespace facebook::react;

static UIScrollView *FindVerticalScrollView(UIView *view)
{
  if ([view isKindOfClass:UIScrollView.class]) {
    UIScrollView *scroll = (UIScrollView *)view;
    if (scroll.scrollEnabled && (scroll.alwaysBounceVertical || scroll.contentSize.height > scroll.bounds.size.height)) {
      return scroll;
    }
  }
  for (UIView *child in view.subviews) {
    UIScrollView *scroll = FindVerticalScrollView(child);
    if (scroll) return scroll;
  }
  return nil;
}

@interface HeadlessLiquidGlassScreen : UIViewController
@property (nonatomic, weak) UIView *screen;
@end

@implementation HeadlessLiquidGlassScreen
- (void)viewDidLayoutSubviews
{
  [super viewDidLayoutSubviews];
  self.screen.frame = self.view.bounds;
}

- (UIScrollView *)contentScrollViewForEdge:(NSDirectionalRectEdge)edge
{
  if (edge == NSDirectionalRectEdgeBottom) {
    UIScrollView *scroll = FindVerticalScrollView(self.screen);
    if (scroll) return scroll;
  }
  return [super contentScrollViewForEdge:edge];
}
@end

@interface HeadlessLiquidGlassTabBarComponentView () <RCTHeadlessLiquidGlassTabBarViewProtocol, UITabBarControllerDelegate>
@end

@implementation HeadlessLiquidGlassTabBarComponentView {
  UITabBarController *_tabs;
  NSMutableArray<HeadlessLiquidGlassScreen *> *_screens;
}

+ (ComponentDescriptorProvider)componentDescriptorProvider
{
  return concreteComponentDescriptorProvider<HeadlessLiquidGlassTabBarComponentDescriptor>();
}

- (instancetype)initWithFrame:(CGRect)frame
{
  if ((self = [super initWithFrame:frame])) {
    static const auto defaultProps = std::make_shared<const HeadlessLiquidGlassTabBarProps>();
    _props = defaultProps;
    _tabs = [UITabBarController new];
    _tabs.delegate = self;
    _screens = [NSMutableArray new];
  }
  return self;
}

- (void)didMoveToWindow
{
  [super didMoveToWindow];
  [self attachController];
}

- (void)didMoveToSuperview
{
  [super didMoveToSuperview];
  [self attachController];
}

- (void)attachController
{
  UIViewController *parent = nil;
  if (self.window) {
    for (UIResponder *responder = self.nextResponder; responder; responder = responder.nextResponder) {
      if ([responder isKindOfClass:UIViewController.class]) {
        parent = (UIViewController *)responder;
        break;
      }
    }
  }
  if (parent == _tabs.parentViewController) return;

  if (_tabs.parentViewController) {
    [_tabs willMoveToParentViewController:nil];
    [_tabs.view removeFromSuperview];
    [_tabs removeFromParentViewController];
  }
  if (parent) {
    [parent addChildViewController:_tabs];
    _tabs.view.frame = self.bounds;
    _tabs.view.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
    [self addSubview:_tabs.view];
    [_tabs didMoveToParentViewController:parent];
  }
}

- (void)mountChildComponentView:(UIView<RCTComponentViewProtocol> *)child index:(NSInteger)index
{
  HeadlessLiquidGlassScreen *screen = [HeadlessLiquidGlassScreen new];
  screen.screen = child;
  [screen.view addSubview:child];
  child.frame = screen.view.bounds;
  [_screens insertObject:screen atIndex:index];
  [self updateTabs];
}

- (void)unmountChildComponentView:(UIView<RCTComponentViewProtocol> *)child index:(NSInteger)index
{
  [child removeFromSuperview];
  [_screens removeObjectAtIndex:index];
  [self updateTabs];
}

- (void)updateProps:(const Props::Shared &)props oldProps:(const Props::Shared &)oldProps
{
  [super updateProps:props oldProps:oldProps];
  [self updateTabs];
}

- (void)updateTabs
{
  const auto &props = static_cast<const HeadlessLiquidGlassTabBarProps &>(*_props);
  for (NSUInteger index = 0; index < _screens.count && index < props.items.size(); index++) {
    const auto &item = props.items[index];
    NSString *title = RCTNSStringFromString(item.title);
    UIImage *image = item.systemImage.empty() ? nil : [UIImage systemImageNamed:RCTNSStringFromString(item.systemImage)];
    UIImage *selectedImage = item.selectedSystemImage.empty() ? nil
      : [UIImage systemImageNamed:RCTNSStringFromString(item.selectedSystemImage)];
    HeadlessLiquidGlassScreen *screen = _screens[index];
    UITabBarItem *tabItem = screen.tabBarItem;
    tabItem.title = title;
    tabItem.image = image;
    tabItem.selectedImage = selectedImage;
    tabItem.badgeValue = item.badge.empty() ? nil : RCTNSStringFromString(item.badge);
  }

#if __IPHONE_OS_VERSION_MAX_ALLOWED >= 260000
  if (@available(iOS 26.0, *)) {
    UITabBarMinimizeBehavior behavior = UITabBarMinimizeBehaviorAutomatic;
    switch (props.minimizeBehavior) {
      case HeadlessLiquidGlassTabBarMinimizeBehavior::Never:
        behavior = UITabBarMinimizeBehaviorNever;
        break;
      case HeadlessLiquidGlassTabBarMinimizeBehavior::OnScrollDown:
        behavior = UITabBarMinimizeBehaviorOnScrollDown;
        break;
      case HeadlessLiquidGlassTabBarMinimizeBehavior::OnScrollUp:
        behavior = UITabBarMinimizeBehaviorOnScrollUp;
        break;
      default:
        break;
    }
    if (_tabs.tabBarMinimizeBehavior != behavior) _tabs.tabBarMinimizeBehavior = behavior;
  }
#endif

  if (![_tabs.viewControllers isEqualToArray:_screens]) {
    [_tabs setViewControllers:[_screens copy] animated:NO];
  }
  if (_screens.count) {
    NSUInteger index = MIN(MAX(0, props.selectedIndex), _screens.count - 1);
    if (_tabs.selectedIndex != index) _tabs.selectedIndex = index;
  }
  _tabs.tabBar.tintColor = RCTUIColorFromSharedColor(props.tintColor);
}

- (BOOL)tabBarController:(UITabBarController *)controller shouldSelectViewController:(UIViewController *)viewController
{
  if (![viewController isKindOfClass:HeadlessLiquidGlassScreen.class]) return YES;
  NSUInteger index = [_screens indexOfObjectIdenticalTo:(HeadlessLiquidGlassScreen *)viewController];
  auto emitter = std::static_pointer_cast<const HeadlessLiquidGlassTabBarEventEmitter>(_eventEmitter);
  if (!emitter || index == NSNotFound) return YES;
  emitter->onTabSelect({.index = static_cast<int>(index)});
  const auto &props = static_cast<const HeadlessLiquidGlassTabBarProps &>(*_props);
  return index == static_cast<NSUInteger>(props.selectedIndex);
}

- (void)prepareForRecycle
{
  [super prepareForRecycle];
  [_tabs willMoveToParentViewController:nil];
  [_tabs.view removeFromSuperview];
  [_tabs removeFromParentViewController];
  [_screens removeAllObjects];
  [_tabs setViewControllers:@[] animated:NO];
}

@end
