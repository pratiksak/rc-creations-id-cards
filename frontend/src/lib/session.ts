import { apiPost } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";

// Call after a successful login: the server has set the httpOnly session cookie,
// and any react-query cache from the previous session must go before the next screen.
export async function beginSession(): Promise<void> {
  queryClient.clear();
}

// Every sign-out control must go through here — clearing only the server session
// would leak the previous admin's cached data to the next login on this browser.
export async function endSession(): Promise<void> {
  try {
    await apiPost("/auth/logout");
  } finally {
    queryClient.clear();
  }
}
