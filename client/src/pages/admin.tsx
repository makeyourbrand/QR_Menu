import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import * as api from "@/lib/api";
import { DashboardLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Users,
  CreditCard,
  AlertCircle,
  IndianRupee,
  Eye,
  Settings,
  Lock,
  Megaphone,
  TrendingUp,
} from "lucide-react";
import { hasOrdering, planName } from "@/lib/plans";
import { IntegrationsDialog } from "@/components/admin/integrations-dialog";

const ymd = (d: Date) => {
  const z = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

export default function AdminPage() {
  const [integrationsFor, setIntegrationsFor] = useState<{ id: string; name: string } | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState("all");

  // Edit subscription modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  
  // Selected details for edit
  const [selectedProfile, setSelectedProfile] = useState<any>(null);
  const [selectedRestaurant, setSelectedRestaurant] = useState<any>(null);
  
  // Edit form state
  const [newPlanType, setNewPlanType] = useState("free");
  const [newExpiryDate, setNewExpiryDate] = useState("");
  const [newPaymentAmount, setNewPaymentAmount] = useState("");
  
  // Admin password confirmation state
  const [adminPassword, setAdminPassword] = useState("");
  const [verifyingPassword, setVerifyingPassword] = useState(false);

  // System parameters mockup state
  const [trialDays, setTrialDays] = useState(30);

  // Edit profile and transfer states
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isConfirmProfileModalOpen, setIsConfirmProfileModalOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Restaurant profile edit form state
  const [editRestName, setEditRestName] = useState("");
  const [editRestLogo, setEditRestLogo] = useState("");
  const [editRestBanner, setEditRestBanner] = useState("");
  const [editRestInsta, setEditRestInsta] = useState("");
  const [editRestFb, setEditRestFb] = useState("");

  // Owner credentials edit form state
  const [editOwnerFullName, setEditOwnerFullName] = useState("");
  const [editOwnerEmail, setEditOwnerEmail] = useState("");
  const [editOwnerPassword, setEditOwnerPassword] = useState("");

  // Transfer ownership states
  const [transferMode, setTransferMode] = useState<"keep" | "existing" | "new">("keep");
  const [transferTargetUserId, setTransferTargetUserId] = useState("");
  const [newOwnerFullName, setNewOwnerFullName] = useState("");
  const [newOwnerEmail, setNewOwnerEmail] = useState("");
  const [newOwnerPassword, setNewOwnerPassword] = useState("");

  // Queries
  const { data: profiles = [], isLoading: loadingProfiles } = useQuery({
    queryKey: ["admin_profiles"],
    queryFn: api.getAllProfiles,
    enabled: !!user,
  });

  const { data: restaurants = [], isLoading: loadingRestaurants } = useQuery({
    queryKey: ["admin_restaurants"],
    queryFn: api.getAllRestaurants,
    enabled: !!user,
  });

  // Mutation to update subscription
  const updateSubscriptionMutation = useMutation({
    mutationFn: (variables: {
      restaurantId: string;
      planType: string;
      planEndDate: string | null;
      lastPaymentAmount: number | null;
    }) =>
      api.updateRestaurantSubscription(
        variables.restaurantId,
        variables.planType,
        variables.planEndDate,
        variables.lastPaymentAmount
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_restaurants"] });
      queryClient.invalidateQueries({ queryKey: ["restaurants"] });
      toast({
        title: "Subscription Updated",
        description: "The subscription details have been updated successfully.",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Update Failed",
        description: err.message || "Failed to update restaurant subscription.",
        variant: "destructive",
      });
    },
  });

  const handleEditClick = (profile: any, restaurant: any) => {
    setSelectedProfile(profile);
    setSelectedRestaurant(restaurant);
    setNewPlanType(restaurant?.plan_type || "free");

    // Expiry date for the date input. An old date that has already passed would
    // save the new plan as expired, so start from 30 days from today instead.
    const end = restaurant?.plan_end_date ? new Date(restaurant.plan_end_date) : null;
    setNewExpiryDate(end && end.getTime() > Date.now() ? ymd(end) : ymd(addDays(new Date(), 30)));
    
    setNewPaymentAmount(restaurant?.last_payment_amount?.toString() || "0");
    setIsEditModalOpen(true);
  };

  const handleSaveClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRestaurant) {
      toast({ title: "No restaurant yet", description: "This user has not created a restaurant, so there is no plan to change.", variant: "destructive" });
      return;
    }
    if (newPlanType !== "free") {
      const end = newExpiryDate ? new Date(`${newExpiryDate}T23:59:59`) : null;
      if (!end || end.getTime() <= Date.now()) {
        toast({ title: "Pick a future expiry date", description: "A paid plan with a past or empty date stays expired. Use +1 month or +1 year.", variant: "destructive" });
        return;
      }
    }
    setIsEditModalOpen(false);
    setIsConfirmModalOpen(true);
  };

  const handleConfirmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRestaurant || !adminPassword) {
      toast({
        title: "Password required",
        description: "Please enter your password to confirm changes.",
        variant: "destructive",
      });
      return;
    }

    setVerifyingPassword(true);
    try {
      // 1. Verify admin password by calling the PostgreSQL RPC function
      const { data: verified, error } = await (api.supabase as any).rpc(
        "verify_admin_action_password",
        { entered_password: adminPassword }
      );

      if (error || !verified) {
        throw new Error("Incorrect override password. Please try again.");
      }

      // 2. Perform the update
      await updateSubscriptionMutation.mutateAsync({
        restaurantId: selectedRestaurant.id,
        planType: newPlanType,
        planEndDate: newPlanType === "free" || !newExpiryDate ? null : new Date(`${newExpiryDate}T23:59:59`).toISOString(),
        lastPaymentAmount: newPaymentAmount ? parseInt(newPaymentAmount, 10) : 0,
      });

      setIsConfirmModalOpen(false);
      setAdminPassword("");
      toast({
        title: "Success",
        description: `Successfully updated plan for ${selectedRestaurant.name}.`,
      });
    } catch (err: any) {
      toast({
        title: "Authorization Failed",
        description: err.message || "Incorrect admin password. Please try again.",
        variant: "destructive",
      });
    } finally {
      setVerifyingPassword(false);
    }
  };

  const handleEditProfileClick = (profile: any, restaurant: any) => {
    setSelectedProfile(profile);
    setSelectedRestaurant(restaurant);

    // Restaurant details
    setEditRestName(restaurant?.name || "");
    setEditRestLogo(restaurant?.logo_url || "");
    setEditRestBanner(restaurant?.banner_url || "");
    setEditRestInsta(restaurant?.instagram_url || "");
    setEditRestFb(restaurant?.facebook_url || "");

    // Owner credentials
    setEditOwnerFullName(profile?.full_name || "");
    setEditOwnerEmail(profile?.email || "");
    setEditOwnerPassword(""); // keep empty initially

    // Reset transfer state
    setTransferMode("keep");
    setTransferTargetUserId("");
    setNewOwnerFullName("");
    setNewOwnerEmail("");
    setNewOwnerPassword("");

    setIsEditProfileOpen(true);
  };

  const handleSaveProfileClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRestaurant) return;
    setIsEditProfileOpen(false);
    setIsConfirmProfileModalOpen(true);
  };

  const handleConfirmProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRestaurant || !adminPassword) {
      toast({
        title: "Password required",
        description: "Please enter your password to confirm changes.",
        variant: "destructive",
      });
      return;
    }

    setSavingProfile(true);
    try {
      // 1. Verify admin password
      const { data: verified, error } = await (api.supabase as any).rpc(
        "verify_admin_action_password",
        { entered_password: adminPassword }
      );

      if (error || !verified) {
        throw new Error("Incorrect override password. Please try again.");
      }

      // Track the ID of the owner who will hold the restaurant at the end of the transaction
      let finalOwnerId = selectedProfile.id;

      // STEP 2: Handle Ownership Transfer Logic
      // If transferring to a brand-new user, call `adminCreateUser` to spawn the user in auth.users and auth.identities
      if (transferMode === "new") {
        if (!newOwnerEmail || !newOwnerPassword || !newOwnerFullName) {
          throw new Error("All fields are required to create a new user profile.");
        }
        // Spawn the new user account and obtain the generated UUID
        const newUserId = await api.adminCreateUser(
          newOwnerEmail,
          newOwnerPassword,
          newOwnerFullName
        );
        finalOwnerId = newUserId;
      } 
      // If transferring to an existing user, check if a target user was selected
      else if (transferMode === "existing") {
        if (!transferTargetUserId) {
          throw new Error("Please select an existing user to transfer to.");
        }
        finalOwnerId = transferTargetUserId;
      }

      // STEP 3: Apply Owner Pointer Changes on Restaurant Table
      // If finalOwnerId is different from the original owner's ID, perform the transfer
      if (finalOwnerId !== selectedProfile.id) {
        await api.updateRestaurantOwner(selectedRestaurant.id, finalOwnerId);
      } 
      // STEP 4: Update Original Owner Credentials (Only when keeping ownership)
      // We only update original user's auth credentials if the restaurant is NOT transferred,
      // which prevents corrupting/overwriting the old owner's login details when transferring to someone else.
      else {
        await api.adminUpdateUser(
          selectedProfile.id,
          editOwnerEmail,
          editOwnerPassword || null,
          editOwnerFullName
        );
      }

      // STEP 5: Save Restaurant Profile Properties
      // Update restaurant details (Name, logo, banner, and social URLs)
      await api.updateRestaurant(selectedRestaurant.id, {
        name: editRestName,
        logo_url: editRestLogo || null,
        banner_url: editRestBanner || null,
        instagram_url: editRestInsta || null,
        facebook_url: editRestFb || null,
      });

      // STEP 6: Refresh Cache and Invalidate Queries
      // Trigger a react-query invalidation for profiles and restaurants list so the dashboard updates
      queryClient.invalidateQueries({ queryKey: ["admin_profiles"] });
      queryClient.invalidateQueries({ queryKey: ["admin_restaurants"] });

      setIsConfirmProfileModalOpen(false);
      setAdminPassword("");
      toast({
        title: "Profile & Settings Saved",
        description: `Successfully updated settings for ${editRestName}.`,
      });
    } catch (err: any) {
      toast({
        title: "Operation Failed",
        description: err.message || "Failed to update profile details.",
        variant: "destructive",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleImpersonate = (restaurantId: string, restaurantName: string) => {
    localStorage.setItem("adminActiveRestaurantId", restaurantId);
    localStorage.setItem("adminActiveRestaurantName", restaurantName);
    toast({
      title: "Context Switched",
      description: `Now viewing menu as: ${restaurantName}`,
    });
    setLocation("/dashboard/menu");
  };

  // Helper formatting functions
  const getDaysRemaining = (endDateStr: string | null) => {
    if (!endDateStr) return 0;
    const endDate = new Date(endDateStr);
    const today = new Date();
    const diffTime = endDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  const isPlanActive = (planType: string | null, endDateStr: string | null) => {
    if (!planType || planType === "free") return false;
    const days = getDaysRemaining(endDateStr);
    return days > 0;
  };

  // Filters & Search
  const filteredProfiles = profiles.filter((profile) => {
    const restaurant = restaurants.find((r) => r.owner_id === profile.id);
    
    // Search filter
    const matchesSearch =
      profile.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (profile.full_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (restaurant?.name || "").toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    // Plan type filter
    if (planFilter === "all") return true;
    if (planFilter === "free") {
      return !restaurant || restaurant.plan_type === "free" || !isPlanActive(restaurant.plan_type, restaurant.plan_end_date);
    }
    return restaurant?.plan_type === planFilter && isPlanActive(restaurant.plan_type, restaurant.plan_end_date);
  });

  // Calculate high-level stats
  const activeSubsCount = restaurants.filter((r) => isPlanActive(r.plan_type, r.plan_end_date)).length;
  const expiredSubsCount = restaurants.length - activeSubsCount;
  const totalRevenue = restaurants.reduce((sum, r) => sum + (r.last_payment_amount || 0), 0);

  // Recent Signups (sorted by creation date descending)
  const recentSignups = [...profiles]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 3);

  const loading = loadingProfiles || loadingRestaurants;

  return (
    <DashboardLayout
      title="Master Admin Panel"
      description="Manage customer accounts, update subscription terms, and audit restaurant configurations."
    >
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-stone-100 p-1 rounded-xl">
          <TabsTrigger value="overview" className="rounded-lg font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm">Overview</TabsTrigger>
          <TabsTrigger value="users" className="rounded-lg font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm">User Accounts</TabsTrigger>
          <TabsTrigger value="settings" className="rounded-lg font-semibold data-[state=active]:bg-white data-[state=active]:shadow-sm">System Settings</TabsTrigger>
        </TabsList>

        {/* TAB 1: OVERVIEW */}
        <TabsContent value="overview" className="space-y-6">
          {/* Metrics Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-white border-stone-200 shadow-sm">
              <CardContent className="pt-6 flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-stone-400 uppercase tracking-wider">Total Users</span>
                  <h3 className="text-3xl font-bold text-stone-900">{profiles.length}</h3>
                  <div className="text-[10px] text-green-500 font-medium flex items-center gap-0.5">
                    <TrendingUp className="h-3 w-3" /> Growth active
                  </div>
                </div>
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                  <Users className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-stone-200 shadow-sm">
              <CardContent className="pt-6 flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-stone-400 uppercase tracking-wider">Active Plans</span>
                  <h3 className="text-3xl font-bold text-stone-900">{activeSubsCount}</h3>
                  <div className="text-[10px] text-stone-400 font-medium">Starter / Growth tiers</div>
                </div>
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                  <CreditCard className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-stone-200 shadow-sm">
              <CardContent className="pt-6 flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-stone-400 uppercase tracking-wider">Expired Tiers</span>
                  <h3 className="text-3xl font-bold text-stone-900">{expiredSubsCount}</h3>
                  <div className="text-[10px] text-amber-500 font-medium">Requires renewal</div>
                </div>
                <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                  <AlertCircle className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-stone-200 shadow-sm">
              <CardContent className="pt-6 flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-stone-400 uppercase tracking-wider">Total Sales</span>
                  <h3 className="text-3xl font-bold text-stone-900">₹{totalRevenue.toLocaleString()}</h3>
                  <div className="text-[10px] text-stone-400 font-medium">Logged subscriptions</div>
                </div>
                <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                  <IndianRupee className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Signups */}
            <Card className="lg:col-span-2 border-stone-200 shadow-sm">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Recent Signups</CardTitle>
                  <CardDescription>Latest users registered on the platform</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {loading ? (
                  <div className="flex items-center justify-center p-6">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#2C5F2D]"></div>
                  </div>
                ) : recentSignups.length === 0 ? (
                  <p className="text-stone-500 text-sm py-4">No users registered yet.</p>
                ) : (
                  <div className="divide-y divide-stone-100">
                    {recentSignups.map((signup) => {
                      const rest = restaurants.find((r) => r.owner_id === signup.id);
                      const isAc = isPlanActive(rest?.plan_type || null, rest?.plan_end_date || null);
                      return (
                        <div key={signup.id} className="py-3 flex items-center justify-between first:pt-0 last:pb-0">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 bg-stone-100 text-stone-600 rounded-full flex items-center justify-center font-bold text-sm">
                              {signup.full_name ? signup.full_name.substring(0, 2).toUpperCase() : "U"}
                            </div>
                            <div>
                              <h5 className="text-sm font-semibold text-stone-900">
                                {rest?.name || "No Restaurant Profile"}
                              </h5>
                              <p className="text-xs text-stone-400">
                                Owner: {signup.full_name || "Unnamed Owner"} • {signup.email}
                              </p>
                            </div>
                          </div>
                          <Badge
                            className={
                              isAc
                                ? hasOrdering(rest?.plan_type)
                                  ? "bg-purple-50 hover:bg-purple-50 text-purple-700 border-purple-200"
                                  : "bg-green-50 hover:bg-green-50 text-green-700 border-green-200"
                                : "bg-stone-100 hover:bg-stone-100 text-stone-600 border-stone-200"
                            }
                          >
                            {isAc
                              ? planName(rest?.plan_type)
                              : "Expired"}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Admin Actions */}
            <Card className="border-stone-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Quick Admin Actions</CardTitle>
                <CardDescription>System control shortcuts</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start gap-3 bg-[#2C5F2D]/5 hover:bg-[#2C5F2D]/10 text-[#2C5F2D] border-none rounded-xl h-12 font-semibold"
                  onClick={() => {
                    const tabTriggers = document.querySelectorAll('button[role="tab"]');
                    const usersTab = tabTriggers[1] as HTMLElement;
                    usersTab?.click();
                  }}
                >
                  <Users className="h-5 w-5" />
                  Manage User Subscriptions
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start gap-3 bg-[#2C5F2D]/5 hover:bg-[#2C5F2D]/10 text-[#2C5F2D] border-none rounded-xl h-12 font-semibold"
                  onClick={() => {
                    const tabTriggers = document.querySelectorAll('button[role="tab"]');
                    const usersTab = tabTriggers[1] as HTMLElement;
                    usersTab?.click();
                    toast({
                      title: "Audit Context",
                      description: "Select 'Inspect Menu' in the accounts table below.",
                    });
                  }}
                >
                  <Eye className="h-5 w-5" />
                  Inspect Restaurant Menus
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start gap-3 bg-red-50 hover:bg-red-100 text-red-600 border-none rounded-xl h-12 font-semibold"
                  onClick={() =>
                    toast({
                      title: "Broadcast Announcement",
                      description: "Broadcast announcements feature is simulated.",
                    })
                  }
                >
                  <Megaphone className="h-5 w-5" />
                  Broadcast Announcement
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2: USER ACCOUNTS & SUBSCRIPTIONS */}
        <TabsContent value="users" className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <Input
                placeholder="Search email, name or brand..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-stone-50 border-stone-200 focus:border-[#2C5F2D] focus:ring-[#2C5F2D]/20 rounded-xl"
              />
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <Select value={planFilter} onValueChange={setPlanFilter}>
                <SelectTrigger className="w-full sm:w-48 bg-stone-50 border-stone-200 rounded-xl">
                  <SelectValue placeholder="All Tiers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Subscriptions</SelectItem>
                  <SelectItem value="basic">Starter (Basic)</SelectItem>
                  <SelectItem value="standard">Growth (Standard)</SelectItem>
                  <SelectItem value="scale">Scale</SelectItem>
                  <SelectItem value="pro">Ultra Pro</SelectItem>
                  <SelectItem value="free">Free / Expired</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Card className="border-stone-200 overflow-hidden shadow-sm">
            <CardContent className="p-0">
              {loading ? (
                <div className="flex items-center justify-center p-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#2C5F2D]"></div>
                </div>
              ) : filteredProfiles.length === 0 ? (
                <div className="text-center p-12 text-stone-500">
                  No accounts found matching search filters.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-stone-50 hover:bg-stone-50">
                      <TableHead>Owner & Restaurant</TableHead>
                      <TableHead>Contact Details</TableHead>
                      <TableHead>Subscription Tier</TableHead>
                      <TableHead>Expiration Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProfiles.map((profile) => {
                      const restaurant = restaurants.find((r) => r.owner_id === profile.id);
                      const daysRemaining = getDaysRemaining(restaurant?.plan_end_date || null);
                      const active = isPlanActive(restaurant?.plan_type || null, restaurant?.plan_end_date || null);

                      return (
                        <TableRow key={profile.id} className="hover:bg-stone-50/50">
                          <TableCell>
                            <div className="font-semibold text-stone-900">
                              {profile.full_name || "Unnamed User"}
                            </div>
                            <div className="text-xs font-semibold text-[#2C5F2D] mt-0.5">
                              {restaurant?.name || "No Restaurant Profile"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-stone-700">{profile.email}</div>
                            <div className="text-xs text-stone-400">ID: {profile.id}</div>
                          </TableCell>
                          <TableCell>
                            {restaurant ? (
                              <Badge
                                variant="outline"
                                className={
                                  active
                                    ? hasOrdering(restaurant.plan_type)
                                      ? "bg-purple-50 text-purple-700 border-purple-200 font-semibold"
                                      : "bg-green-50 text-green-700 border-green-200 font-semibold"
                                    : "bg-stone-100 text-stone-600 border-stone-200"
                                }
                              >
                                {active
                                  ? planName(restaurant.plan_type)
                                  : "Expired / Free"}
                              </Badge>
                            ) : (
                              <span className="text-stone-400 text-xs">No profile</span>
                            )}
                          </TableCell>
                          <TableCell className="text-stone-700">
                            {restaurant?.plan_end_date ? (
                              <div>
                                <span className="font-medium">
                                  {new Date(restaurant.plan_end_date).toLocaleDateString()}
                                </span>
                                {active ? (
                                  <div className="text-xs text-stone-400">
                                    ({daysRemaining} days remaining)
                                  </div>
                                ) : (
                                  <div className="text-xs text-red-500 font-semibold">
                                    Expired
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-stone-400">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right space-x-1.5 whitespace-nowrap">
                            {!restaurant && (
                              <span className="text-xs text-stone-400">No restaurant yet, so no plan to edit</span>
                            )}
                            {restaurant && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEditClick(profile, restaurant)}
                                  className="h-8 text-xs font-semibold rounded-lg bg-white border-stone-200 hover:bg-stone-50"
                                >
                                  Edit Plan
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEditProfileClick(profile, restaurant)}
                                  className="h-8 text-xs font-semibold rounded-lg bg-white border-stone-200 hover:bg-stone-50"
                                >
                                  Edit Profile
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setIntegrationsFor({ id: restaurant.id, name: restaurant.name })}
                                  className="h-8 text-xs font-semibold rounded-lg bg-white border-stone-200 hover:bg-stone-50"
                                >
                                  Payments & WhatsApp
                                </Button>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => handleImpersonate(restaurant.id, restaurant.name)}
                                  className="h-8 text-xs font-semibold rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-200"
                                >
                                  <Eye className="h-3 w-3 mr-1" /> Inspect Menu
                                </Button>
                              </>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: SYSTEM SETTINGS */}
        <TabsContent value="settings" className="space-y-6">
          <Card className="border-stone-200 shadow-sm max-w-2xl">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Settings className="h-5 w-5 text-[#2C5F2D]" />
                Platform Defaults
              </CardTitle>
              <CardDescription>
                Configure default settings applied to new client restaurant accounts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between py-2 border-b">
                <div>
                  <Label className="font-semibold">Free Trial Period (Days)</Label>
                  <p className="text-xs text-stone-400">Length of the free Growth trial on account creation.</p>
                </div>
                <Input
                  type="number"
                  value={trialDays}
                  onChange={(e) => setTrialDays(parseInt(e.target.value, 10))}
                  className="w-20 bg-stone-50 border-stone-200 rounded-lg text-right"
                />
              </div>
              <div className="flex justify-end pt-2">
                <Button
                  onClick={() =>
                    toast({
                      title: "Settings Saved",
                      description: "Global system defaults have been updated.",
                    })
                  }
                  className="bg-[#2C5F2D] hover:bg-[#234a24] text-white rounded-xl font-semibold"
                >
                  Save Config
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* DIALOG: EDIT SUBSCRIPTION PLAN */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-md bg-white rounded-2xl">
          <DialogHeader>
            <DialogTitle>Edit Plan Status</DialogTitle>
            <DialogDescription>
              Adjust subscription details for this account.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveClick} className="space-y-4 py-2">
            <div className="space-y-1">
              <Label className="text-stone-500 text-xs uppercase tracking-wider font-semibold">Restaurant</Label>
              <Input value={selectedRestaurant?.name || ""} disabled className="bg-stone-50 border-stone-200 rounded-xl" />
            </div>
            <div className="space-y-1">
              <Label className="text-stone-500 text-xs uppercase tracking-wider font-semibold">Owner Email</Label>
              <Input value={selectedProfile?.email || ""} disabled className="bg-stone-50 border-stone-200 rounded-xl" />
            </div>
            <div className="space-y-1">
              <Label className="text-stone-500 text-xs uppercase tracking-wider font-semibold">Subscription Plan</Label>
              <Select value={newPlanType} onValueChange={setNewPlanType}>
                <SelectTrigger className="bg-stone-50 border-stone-200 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Free / Expired</SelectItem>
                  <SelectItem value="basic">Starter (Basic)</SelectItem>
                  <SelectItem value="standard">Growth (Standard)</SelectItem>
                  <SelectItem value="scale">Scale</SelectItem>
                  <SelectItem value="pro">Ultra Pro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-stone-500 text-xs uppercase tracking-wider font-semibold">Expiration Date</Label>
              <Input
                type="date"
                value={newExpiryDate}
                onChange={(e) => setNewExpiryDate(e.target.value)}
                className="bg-stone-50 border-stone-200 rounded-xl"
                disabled={newPlanType === "free"}
              />
              {newPlanType !== "free" && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    ["+1 month", 30],
                    ["+3 months", 90],
                    ["+1 year", 365],
                  ].map(([label, days]) => (
                    <button
                      key={label as string}
                      type="button"
                      onClick={() => setNewExpiryDate(ymd(addDays(new Date(), days as number)))}
                      className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-50"
                    >
                      {label} from today
                    </button>
                  ))}
                </div>
              )}
              {selectedRestaurant && restaurants.filter((r) => r.owner_id === selectedRestaurant.owner_id).length > 1 && (
                <p className="text-xs text-stone-500 pt-1">
                  This owner has {restaurants.filter((r) => r.owner_id === selectedRestaurant.owner_id).length} outlets. All of them get this plan.
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-stone-500 text-xs uppercase tracking-wider font-semibold">Payment Amount Logged (INR)</Label>
              <Input
                type="number"
                value={newPaymentAmount}
                onChange={(e) => setNewPaymentAmount(e.target.value)}
                className="bg-stone-50 border-stone-200 rounded-xl"
              />
            </div>
            <DialogFooter className="pt-4 flex gap-2">
              <Button type="button" variant="outline" onClick={() => setIsEditModalOpen(false)} className="rounded-xl border-stone-200">
                Cancel
              </Button>
              <Button type="submit" className="bg-[#2C5F2D] hover:bg-[#234a24] text-white rounded-xl font-semibold">
                Proceed
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: PASSWORD CONFIRMATION */}
      <Dialog open={isConfirmModalOpen} onOpenChange={setIsConfirmModalOpen}>
        <DialogContent className="max-w-md bg-white rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-600">
              <Lock className="h-5 w-5" />
              Confirm Administrator Password
            </DialogTitle>
            <DialogDescription>
              To complete the subscription update for <strong>{selectedRestaurant?.name}</strong>, please enter your admin password.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmSubmit} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="admin-password">Admin Password</Label>
              <Input
                id="admin-password"
                type="password"
                placeholder="••••••••"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                required
                className="bg-stone-50 border-stone-200 rounded-xl"
              />
            </div>
            <DialogFooter className="pt-4 flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsConfirmModalOpen(false);
                  setIsEditModalOpen(true);
                  setAdminPassword("");
                }}
                disabled={verifyingPassword}
                className="rounded-xl border-stone-200"
              >
                Back
              </Button>
              <Button
                type="submit"
                disabled={verifyingPassword}
                className="bg-[#2C5F2D] hover:bg-[#234a24] text-white rounded-xl font-semibold flex items-center gap-2"
              >
                {verifyingPassword ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Verifying...
                  </>
                ) : (
                  "Confirm Change"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Profile & Settings Dialog */}
      <Dialog
        open={isEditProfileOpen}
        onOpenChange={(open) => {
          setIsEditProfileOpen(open);
          if (!open) {
            setSelectedProfile(null);
            setSelectedRestaurant(null);
          }
        }}
      >
        <DialogContent className="mx-4 sm:mx-auto max-w-2xl max-h-[90vh] overflow-y-auto" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>Edit Profile & Settings</DialogTitle>
            <DialogDescription>
              Manage credentials, restaurant profile information, and transfer options.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveProfileClick} className="space-y-6 py-4">
            
            {/* Grid for two sections: Owner Credentials and Restaurant Profile */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* SECTION A: OWNER CREDENTIALS */}
              <div className="space-y-4 border-r border-stone-100 pr-0 md:pr-6">
                <h4 className="font-bold text-stone-900 text-sm uppercase tracking-wider border-b pb-2 mb-2">Owner Credentials</h4>
                
                <div className="grid gap-1.5">
                  <Label htmlFor="ownerNameInput">Full Name</Label>
                  <Input
                    id="ownerNameInput"
                    value={editOwnerFullName}
                    onChange={(e) => setEditOwnerFullName(e.target.value)}
                    required
                  />
                </div>
                
                <div className="grid gap-1.5">
                  <Label htmlFor="ownerEmailInput">Login Email</Label>
                  <Input
                    id="ownerEmailInput"
                    type="email"
                    value={editOwnerEmail}
                    onChange={(e) => setEditOwnerEmail(e.target.value)}
                    required
                  />
                </div>
                
                <div className="grid gap-1.5">
                  <Label htmlFor="ownerPassInput">Reset Password</Label>
                  <Input
                    id="ownerPassInput"
                    type="password"
                    placeholder="Leave blank to keep unchanged"
                    value={editOwnerPassword}
                    onChange={(e) => setEditOwnerPassword(e.target.value)}
                  />
                </div>
              </div>

              {/* SECTION B: RESTAURANT PROFILE */}
              <div className="space-y-4">
                <h4 className="font-bold text-stone-900 text-sm uppercase tracking-wider border-b pb-2 mb-2">Restaurant Profile</h4>
                
                <div className="grid gap-1.5">
                  <Label htmlFor="restNameInput">Restaurant Name</Label>
                  <Input
                    id="restNameInput"
                    value={editRestName}
                    onChange={(e) => setEditRestName(e.target.value)}
                    required
                  />
                </div>
                
                <div className="grid gap-1.5">
                  <Label htmlFor="restLogoInput">Logo URL</Label>
                  <Input
                    id="restLogoInput"
                    type="url"
                    value={editRestLogo}
                    onChange={(e) => setEditRestLogo(e.target.value)}
                  />
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="restBannerInput">Banner URL</Label>
                  <Input
                    id="restBannerInput"
                    type="url"
                    value={editRestBanner}
                    onChange={(e) => setEditRestBanner(e.target.value)}
                  />
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="restInstaInput">Instagram URL</Label>
                  <Input
                    id="restInstaInput"
                    type="url"
                    value={editRestInsta}
                    onChange={(e) => setEditRestInsta(e.target.value)}
                  />
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="restFbInput">Facebook URL</Label>
                  <Input
                    id="restFbInput"
                    type="url"
                    value={editRestFb}
                    onChange={(e) => setEditRestFb(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* SECTION C: TRANSFER OWNERSHIP (FULL WIDTH) */}
            <div className="border-t border-stone-100 pt-4 space-y-4">
              <h4 className="font-bold text-stone-900 text-sm uppercase tracking-wider border-b pb-2">Transfer Restaurant Ownership</h4>
              
              <div className="grid gap-2">
                <Label htmlFor="transferSelect">Transfer Mode</Label>
                <select
                  id="transferSelect"
                  value={transferMode}
                  onChange={(e) => setTransferMode(e.target.value as any)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="keep">Keep Current Owner</option>
                  <option value="existing">Transfer to Existing User</option>
                  <option value="new">Create New User & Transfer</option>
                </select>
              </div>

              {/* Mode: Existing User */}
              {transferMode === "existing" && (
                <div className="grid gap-2 animate-in fade-in slide-in-from-top-1 duration-200">
                  <Label htmlFor="existingUserSelect">Select Owner Account</Label>
                  <select
                    id="existingUserSelect"
                    value={transferTargetUserId}
                    onChange={(e) => setTransferTargetUserId(e.target.value)}
                    required
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Choose an account...</option>
                    {profiles
                      .filter((p) => p.id !== selectedProfile?.id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name || "Unnamed Owner"} ({p.email})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {/* Mode: Create New User */}
              {transferMode === "new" && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-stone-50 border rounded-xl animate-in fade-in slide-in-from-top-1 duration-200">
                  <div className="grid gap-1.5">
                    <Label htmlFor="newOwnerName">New Username/Full Name</Label>
                    <Input
                      id="newOwnerName"
                      placeholder="e.g. John Doe"
                      value={newOwnerFullName}
                      onChange={(e) => setNewOwnerFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="newOwnerEmail">New Email</Label>
                    <Input
                      id="newOwnerEmail"
                      type="email"
                      placeholder="e.g. john@example.com"
                      value={newOwnerEmail}
                      onChange={(e) => setNewOwnerEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="newOwnerPass">New Password</Label>
                    <Input
                      id="newOwnerPass"
                      type="password"
                      placeholder="••••••••"
                      value={newOwnerPassword}
                      onChange={(e) => setNewOwnerPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setIsEditProfileOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#2C5F2D] hover:bg-[#234a24] text-white">
                Save Profile Settings
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Profile Override Confirmation Dialog */}
      <Dialog
        open={isConfirmProfileModalOpen}
        onOpenChange={(open) => {
          setIsConfirmProfileModalOpen(open);
          if (!open) {
            setAdminPassword("");
          }
        }}
      >
        <DialogContent className="max-w-md bg-white rounded-2xl" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-600">
              <Lock className="h-5 w-5" />
              Authorize Profile Actions
            </DialogTitle>
            <DialogDescription>
              This action modifies critical owner credentials. Enter the master admin override password to confirm.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmProfileSubmit} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="adminPasswordConfirmProfile">Override Password</Label>
              <Input
                id="adminPasswordConfirmProfile"
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                required
                autoFocus
                className="bg-stone-50 border-stone-200 rounded-xl"
              />
            </div>
            <DialogFooter className="pt-4 flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsConfirmProfileModalOpen(false);
                  setIsEditProfileOpen(true);
                }}
                disabled={savingProfile}
                className="rounded-xl border-stone-200"
              >
                Go Back
              </Button>
              <Button
                type="submit"
                disabled={savingProfile}
                className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold flex items-center gap-2"
              >
                {savingProfile ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    Saving Changes...
                  </>
                ) : (
                  "Confirm Override"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <IntegrationsDialog restaurant={integrationsFor} onClose={() => setIntegrationsFor(null)} />
    </DashboardLayout>
  );
}
