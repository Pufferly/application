use super::CLIENT;
use serde::Serialize;
use std::time::Duration;
use tokio::net::TcpStream;
use tokio::time::timeout;

const INTERNET_HOSTS: [&str; 2] = ["1.1.1.1:443", "8.8.8.8:443"];
const INTERNET_TIMEOUT: Duration = Duration::from_secs(2);

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum ConnectionError {
    NoConnection,
    ServerUnavailable
}

async fn has_internet(hosts: &[&str]) -> bool {
    for host in hosts {
        if matches!(timeout(INTERNET_TIMEOUT, TcpStream::connect(host)).await, Ok(Ok(_))) {
            return true;
        }
    }
    false
}

async fn check_with(url: &str, hosts: &[&str]) -> Result<(), ConnectionError> {
    match CLIENT.get(format!("{url}/api/health")).send().await {
        Ok(response) if response.status().is_success() => Ok(()),
        Ok(_) => Err(ConnectionError::ServerUnavailable),
        Err(_) if has_internet(hosts).await => Err(ConnectionError::ServerUnavailable),
        Err(_) => Err(ConnectionError::NoConnection)
    }
}

pub async fn check() -> Result<(), ConnectionError> {
    check_with(&super::url(), &INTERNET_HOSTS).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Read, Write};
    use std::net::TcpListener;

    const CLOSED: &str = "127.0.0.1:9";

    fn answering(status: &'static str) -> String {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap().to_string();
        std::thread::spawn(move || {
            for stream in listener.incoming() {
                let mut stream = stream.unwrap();
                let _ = stream.read(&mut [0; 1024]);
                let _ = write!(stream, "HTTP/1.1 {status}\r\ncontent-length: 0\r\nconnection: close\r\n\r\n");
            }
        });
        address
    }

    fn checked(server: &str, internet: &str) -> Result<(), ConnectionError> {
        tauri::async_runtime::block_on(check_with(&format!("http://{server}"), &[internet]))
    }

    #[test]
    fn accepts_a_working_server() {
        assert_eq!(checked(&answering("200 OK"), CLOSED), Ok(()));
    }

    #[test]
    fn notices_a_broken_server() {
        assert_eq!(checked(&answering("503 Service Unavailable"), CLOSED), Err(ConnectionError::ServerUnavailable));
    }

    #[test]
    fn tells_a_silent_server_from_a_missing_network() {
        assert_eq!(checked(CLOSED, &answering("200 OK")), Err(ConnectionError::ServerUnavailable));
        assert_eq!(checked(CLOSED, CLOSED), Err(ConnectionError::NoConnection));
    }
}